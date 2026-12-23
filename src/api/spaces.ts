import type { Booking, ParkingWindow, VehicleKind } from './types'

export const kinds = ['Car', 'Bike', 'Bus'] as const
export const floors = ['Ground floor', 'First floor'] as const

export function bayRows(kind: VehicleKind) {
  const prefix = { Car: 'C', Bike: 'B', Bus: 'L' }[kind]
  return floors.slice(0, kind === 'Bus' ? 1 : 2).map((_, floor) =>
    Array.from({ length: kind === 'Bus' ? 8 : 10 }, (_, i) =>
      prefix + (floor ? '1' : 'G') + '-' + String(i + 1).padStart(2, '0')))
}

// Distribute seeded vacancies across floors, then subtract live reservations.
export function spaceInventory(slot: ParkingWindow, kind: VehicleKind, bookings: Booking[]) {
  const rows = bayRows(kind)
  const spaces = rows.flat()
  const offset = Math.floor(slot.start / 3600000) + slot.groundId.length
  const count = kind === 'Car' ? slot.remaining
    : kind === 'Bus' ? Math.min(8, Math.floor(slot.remaining / 2))
    : slot.remaining === 0 ? 0 : Math.min(20, slot.remaining + 4)
  const available = new Set<string>()
  for (let i = 0; i < count; i++) {
    const row = rows[i % rows.length]
    available.add(row[(offset + Math.floor(i / rows.length) * 3) % row.length])
  }
  const reserved = new Set<string>()
  let legacy = 0
  for (const booking of bookings) {
    if (booking.windowId !== slot.id || booking.status !== 'confirmed' || (booking.kind ?? 'Car') !== kind) continue
    if (booking.spaces) booking.spaces.forEach(id => reserved.add(id))
    else legacy += booking.vehicles.length
  }
  const free = spaces.filter(id => available.has(id)).slice(legacy).filter(id => !reserved.has(id))
  return { ...slot, capacity: spaces.length, remaining: free.length, free }
}


export function floorLabel(id: string) {
  return id[1] === '1' ? floors[1] : floors[0]
}
