import { normalizePhone, validate } from '../utils/validation'
import { seed } from './seed'
import type { Booking, BookingRequest, ParkingWindow } from './types'

export function createMockApi({
  failureRate = 0.2,
  loseBookingResponse = (): boolean => false,
  random = Math.random,
  now = Date.now,
  wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
} = {}) {
  const { grounds, windows } = seed(now())
  const bookings: Booking[] = []
  const receipts = new Map<string, { payload: string; booking: Booking; slot: ParkingWindow }>()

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
    async getGrounds() {
      await network()
      return structuredClone(grounds)
    },
    async getWindows(groundId: string, date: string) {
      await network()
      return structuredClone(windows.filter(w => w.groundId === groundId && w.date === date))
    },
    async createBooking(request: BookingRequest & { idempotencyKey: string }) {
      const { idempotencyKey } = request
      const { data, errors } = validate(request)
      await network()
      if (!idempotencyKey?.trim()) throw new Error('Missing booking key.')
      const payload = JSON.stringify(data)
      // No await from receipt lookup through commit, even for concurrent retries.
      const saved = receipts.get(idempotencyKey)
      if (saved) {
        if (saved.payload !== payload) throw new Error('Booking key already used for different details.')
        return structuredClone({ booking: saved.booking, slot: saved.slot })
      }
      const error = Object.values(errors)[0]
      if (error) throw new Error(error)
      const slot = upcoming(data.windowId)
      if (!slot.remaining) throw new Error('This window is full.')
      if (data.vehicles.length > slot.remaining) throw new Error('Not enough spaces remaining.')
      const ground = grounds.find(item => item.id === slot.groundId)
      if (!ground) throw new Error('Unknown parking ground.')
      const booking: Booking = {
        ...data, id: 'TDB-' + (bookings.length + 1), status: 'confirmed',
        groundName: ground.name, date: slot.date, start: slot.start,
      }
      slot.remaining -= data.vehicles.length
      bookings.push(booking)
      receipts.set(idempotencyKey, structuredClone({ payload, booking, slot }))
      if (loseBookingResponse()) {
        throw new Error('Confirmation was lost. Retry with the same details to recover your booking.')
      }
      return structuredClone({ booking, slot })
    },
    async getBookings(phone: string) {
      await network()
      return structuredClone(bookings.filter(b => b.phone === normalizePhone(phone)))
    },
    async cancelBooking(bookingId: string) {
      await network()
      const booking = bookings.find(b => b.id === bookingId)
      if (!booking || booking.status !== 'confirmed') throw new Error('No active booking found.')
      const slot = upcoming(booking.windowId)
      slot.remaining += booking.vehicles.length
      booking.status = 'cancelled'
      return structuredClone(booking)
    },
  }
}

export const api = createMockApi()
