import { kinds, spaceInventory } from './spaces'
import { currentSession, deviceStorage, duration, tripsKey } from './planner'
import { normalizePhone, validate } from '../utils/validation'
import { seed } from './seed'
import type { Booking, BookingRequest, ParkingWindow, VehicleKind } from './types'

interface StoreOptions {
  storage?: Storage
  account?: () => string | undefined
  failureRate?: number
  loseBookingResponse?: () => boolean
  random?: () => number
  now?: () => number
  wait?: (ms: number) => Promise<void>
}

export function createMockApi({
  storage,
  account = () => undefined,
  failureRate = 0.2,
  loseBookingResponse = (): boolean => false,
  random = Math.random,
  now = Date.now,
  wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
}: StoreOptions = {}) {
  const { grounds, windows } = seed(now())
  type RecordEntry = { key: string; owner?: string; payload: string; booking: Booking; slot: ParkingWindow }
  let entries: RecordEntry[] = []
  const listeners = new Set<() => void>()
  let revision = 0

  function refresh() {
    if (!storage) return
    const saved: RecordEntry[] = JSON.parse(storage.getItem(tripsKey) ?? '[]')
    entries = [...entries.filter(entry => !entry.owner), ...saved]
  }

  function commit(next: RecordEntry[]) {
    if (storage && account()) {
      try {
        storage.setItem(tripsKey, JSON.stringify(next.filter(entry => entry.owner)))
      } catch { throw new Error('Could not save on this device.') }
    }
    entries = next
    revision++
    listeners.forEach(notify => notify())
  }

  function availability(slot: ParkingWindow, kind: VehicleKind) {
    return spaceInventory(slot, kind, entries.map(entry => entry.booking))
  }

  function mine(owner: string | undefined) {
    return entries.filter(entry => entry.owner === owner).map(entry => entry.booking)
  }

  async function network() {
    await wait(200 + Math.floor(random() * 1301))
    if (random() < failureRate) throw new Error('Network error. Please try again.')
  }

  function upcoming(id: string) {
    const slot = windows.find(item => item.id === id)
    if (!slot) throw new Error('Unknown parking window.')
    if (slot.start <= now()) throw new Error('This window has already started.')
    return slot
  }

  return {
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => { listeners.delete(notify) }
    },
    revision: () => revision,
    itinerary() {
      refresh()
      const owner = account()
      return owner ? structuredClone(mine(owner)).sort((a, b) => a.start - b.start) : []
    },
    async getGrounds() {
      await network()
      return structuredClone(grounds)
    },
    async getWindows(groundId: string, date: string, kind: VehicleKind = 'Car'): Promise<ParkingWindow[]> {
      await network()
      refresh()
      return windows.filter(w => w.groundId === groundId && w.date === date).map(slot => availability(slot, kind))
    },
    async createBooking(request: BookingRequest & { idempotencyKey: string }) {
      const { idempotencyKey } = request
      const { data, errors } = validate(request)
      await network()
      if (!idempotencyKey?.trim()) throw new Error('Missing booking key.')
      const payload = JSON.stringify(data)
      // No await from receipt lookup through commit, even for concurrent retries.
      refresh()
      const owner = account()
      if (owner && owner !== data.phone) throw new Error('Check the signed-in mobile number.')
      const saved = entries.find(entry => entry.key === idempotencyKey && entry.owner === owner)
      if (saved) {
        if (saved.payload !== payload) throw new Error('Booking key already used for different details.')
        return structuredClone({ booking: saved.booking, slot: saved.slot })
      }
      const error = Object.values(errors)[0]
      if (error) throw new Error(error)
      if (!kinds.includes(data.kind)) throw new Error('Choose a vehicle')
      const slot = availability(upcoming(data.windowId), data.kind)
      if (owner && mine(owner).some(b => b.phone === data.phone && b.status === 'confirmed'
        && Math.abs(slot.start - b.start) < duration)) {
        throw new Error('This time overlaps another booking. Choose a different time.')
      }
      if (!slot.remaining) throw new Error('This window is full.')
      if (data.vehicles.length > slot.remaining) throw new Error('Not enough spaces remaining.')
      if (data.spaces && !owner) throw new Error('Sign in')
      const spaces = data.spaces ?? slot.free.slice(0, data.vehicles.length)
      if (spaces.length !== data.vehicles.length || new Set(spaces).size !== spaces.length ||
        spaces.some(id => !slot.free.includes(id))) {
        throw new Error('Space unavailable. Choose another space.')
      }
      const ground = grounds.find(item => item.id === slot.groundId)
      if (!ground) throw new Error('Unknown parking ground.')
      const booking: Booking = {
        ...data, spaces, id: 'TDB-' + (Math.max(0, ...entries.map(e => Number(e.booking.id.slice(4)))) + 1), status: 'confirmed',
        temple: ground.temple, groundName: ground.name, date: slot.date, start: slot.start,
      }
      slot.free = slot.free.filter(id => !spaces.includes(id))
      slot.remaining = slot.free.length
      commit([...entries, { owner, key: idempotencyKey, payload, booking, slot }])
      if (loseBookingResponse()) {
        throw new Error('Confirmation was lost. Retry with the same details to recover your booking.')
      }
      return structuredClone({ booking, slot })
    },
    async getBookings(phone: string) {
      await network()
      refresh()
      return structuredClone(mine(account()).filter(b => b.phone === normalizePhone(phone)))
    },
    async cancelBooking(bookingId: string) {
      await network()
      refresh()
      const booking = mine(account()).find(b => b.id === bookingId)
      if (!booking || booking.status !== 'confirmed') throw new Error('No active booking found.')
      upcoming(booking.windowId)
      const cancelled: Booking = { ...booking, status: 'cancelled' }
      commit(entries.map(entry => entry.booking === booking ? { ...entry, booking: cancelled } : entry))
      return structuredClone(cancelled)
    },
  }
}

export const api = createMockApi({
  storage: deviceStorage(),
  account: () => currentSession()?.phone,
})
