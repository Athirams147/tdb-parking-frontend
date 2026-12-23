import { afterEach, expect, test } from 'vitest'
import { createMockApi } from './mockApi'
import { duration, reminder, tripsKey } from './planner'

const phone = '9876543210'
const start = Date.parse('2026-12-24T06:00:00+05:30')
function open(phoneNumber = phone) {
  return createMockApi({ storage: localStorage, account: () => phoneNumber,
    now: () => start - 7200000, failureRate: 0, wait: async () => {} })
}
const request = { name: 'Anu', phone, vehicles: ['KL01AB1234'],
  windowId: 'nilakkal-2026-12-24-06', idempotencyKey: 'one' }

afterEach(() => localStorage.removeItem(tripsKey))

test('restores a receipt, protects account boundaries and restores spaces once', async () => {
  const original = await open().createBooking(request)
  expect(await open().createBooking(request)).toEqual(original)
  expect(open().itinerary()).toEqual([original.booking])
  const other = open('9876543211')
  expect(other.itinerary()).toEqual([])
  expect(await other.getBookings(phone)).toEqual([])
  await expect(other.cancelBooking(original.booking.id)).rejects.toThrow('No active')
  const count = async () => (await open().getWindows('nilakkal', '2026-12-24'))[1].remaining
  expect(await count()).toBe(9)
  await open().cancelBooking(original.booking.id)
  await expect(open().cancelBooking(original.booking.id)).rejects.toThrow('No active')
  expect(await count()).toBe(10)
  expect(open().itinerary()[0].status).toBe('cancelled')
})

test('blocks overlapping temples and accepts separate visits', async () => {
  const { booking } = await open().createBooking(request)
  const second = { ...request, windowId: 'amb-east-2026-12-24-06', idempotencyKey: 'two' }
  await expect(open().createBooking(second)).rejects.toThrow('overlaps')
  await open().createBooking({ ...second, windowId: 'vai-west-2026-12-24-12', idempotencyKey: 'three' })
  await open().createBooking({ ...second, windowId: 'amb-east-2026-12-25-06', idempotencyKey: 'four' })
  expect(open().itinerary().map(b => b.temple)).toEqual(['Sabarimala', 'Vaikom', 'Ambalappuzha'])
  await open().cancelBooking(booking.id)
  await expect(open().createBooking(second)).resolves.toBeDefined()
})

test('reminders follow the IST date, start, end and cancellation boundaries', async () => {
  const { booking } = await open().createBooking(request)
  expect(reminder(booking, start - 7 * 3600000)).toBeUndefined()
  expect(reminder(booking, start - 6 * 3600000)).toBe('Parking today')
  expect(reminder(booking, start - 30 * 60000)).toBe('Parking starts soon')
  expect(reminder(booking, start)).toBe('Parking in progress')
  expect(reminder(booking, start + duration - 15 * 60000)).toBe('Parking ends soon')
  expect(reminder(booking, start + duration)).toBeUndefined()
  expect(reminder({ ...booking, status: 'cancelled' }, start)).toBeUndefined()
})


test('specific bays are protected across accounts and released by cancellation', async () => {
  const store = open()
  const [ , slot ] = await store.getWindows('nilakkal', '2026-12-24', 'Car')
  const spot = slot.free?.find(id => id.startsWith('C1-'))
  if (!spot) throw new Error('Expected first floor car parking')
  const manual = { ...request, kind: 'Car' as const, spaces: [spot] }
  const other = open('9876543211')
  const second = { ...manual, phone: '9876543211', idempotencyKey: 'second' }
  const saved = await store.createBooking(manual)
  await expect(other.createBooking(second)).rejects.toThrow('Space unavailable')
  await expect(store.createBooking({ ...manual, spaces: ['CG-01'] })).rejects.toThrow('different details')
  expect(open().itinerary()[0].spaces).toEqual([spot])
  await store.cancelBooking(saved.booking.id)
  expect((await other.createBooking(second)).booking.spaces).toEqual([spot])
})

test('vehicle zones and time windows have independent inventories', async () => {
  const api = open()
  const slots = await api.getWindows('nilakkal', '2026-12-24', 'Bike')
  const bike = slots[1].free?.[0]
  if (!bike) throw new Error('Expected an available bike space')
  expect(slots[1].free).not.toEqual(slots[3].free)
  const buses = await api.getWindows('nilakkal', '2026-12-24', 'Bus')
  expect(buses[1].free?.every(id => id.startsWith('LG-'))).toBe(true)
  await expect(api.createBooking({ ...request, kind: 'Bus', spaces: [bike] })).rejects.toThrow('Space unavailable')
  await api.createBooking({ ...request, kind: 'Bike', spaces: [bike] })
  expect((await api.getWindows('nilakkal', '2026-12-24', 'Bike'))[1].free).not.toContain(bike)
  expect((await api.getWindows('nilakkal', '2026-12-24', 'Car'))[1].remaining).toBe(10)
  expect((await api.getWindows('nilakkal', '2026-12-24', 'Bus'))[1]).toEqual(buses[1])
})
