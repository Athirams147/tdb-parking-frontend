import { normalizePhone, validate } from '../utils/validation'
import { seed } from './seed'
import type { Booking, BookingRequest } from './types'

export function createMockApi({
  failureRate = 0.2,
  random = Math.random,
  now = Date.now,
  wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
} = {}) {
  const { grounds, windows } = seed(now())
  const bookings: Booking[] = []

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
    async createBooking(request: BookingRequest) {
      const { data, errors } = validate(request)
      await network()
      const error = Object.values(errors)[0]
      if (error) throw new Error(error)
      // No await between reading current availability and committing the reservation.
      const slot = upcoming(data.windowId)
      if (!slot.remaining) throw new Error('This window is full.')
      if (data.vehicles.length > slot.remaining) throw new Error('Not enough spaces remaining.')
      const booking: Booking = { ...data, id: 'TDB-' + (bookings.length + 1), status: 'confirmed' }
      slot.remaining -= data.vehicles.length
      bookings.push(booking)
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
