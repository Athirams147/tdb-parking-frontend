import type { Booking } from './types'
import { parkingDates } from '../utils/dateTime'

export const duration = 3 * 60 * 60 * 1000
export const sessionKey = 'tdb.demo.session.v1'
export const tripsKey = 'tdb.demo.trips.v1'
export interface Session { name: string; phone: string; signedIn: number }

export function deviceStorage() {
  try {
    const storage = window.localStorage
    const saved = JSON.parse(storage.getItem(tripsKey) ?? '[]')
    if (Array.isArray(saved) && saved.every(entry =>
      typeof entry?.owner === 'string' && typeof entry.booking?.id === 'string'
      && Array.isArray(entry.booking.vehicles) && Number.isFinite(entry.booking.start)
    )) return storage
  } catch { /* Keep the guest flow available when storage is blocked. */ }
  return undefined
}

export function currentSession(): Session | null {
  try {
    if (!deviceStorage()) return null
    const session = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null')
    return typeof session?.name === 'string' && /^\d{10}$/.test(session.phone)
      && Number.isFinite(session.signedIn) ? session : null
  } catch { return null }
}

export function reminder(booking: Booking, now: number) {
  if (booking.status !== 'confirmed') return
  const until = booking.start - now
  const left = until + duration
  if (left <= 0) return
  if (left <= 15 * 60000) return 'Parking ends soon'
  if (until <= 0) return 'Parking in progress'
  if (until <= 30 * 60000) return 'Parking starts soon'
  if (parkingDates(now)[0] === booking.date) return 'Parking today'
}
