import { expect, test } from 'vitest'
import { createMockApi } from './mockApi'

const now = () => Date.parse('2026-12-22T20:00Z') // Dec 23, 01:30 IST
const options = { now, failureRate: 0, wait: async () => {} }
const date = '2026-12-23'
const request = {
  idempotencyKey: 'intent-a',
  windowId: 'nilakkal-2026-12-23-06',
  name: ' Anu ',
  phone: '+91 9876543210',
  vehicles: ['kl-01 ab 1234', 'KL01AB1235', 'KL01AB1236'],
}

test.each([
  ['09', 'full'],
  ['00', 'already started'],
  ['21', 'Not enough spaces'],
])('rejects a reservation at %s IST when %s', async (hour, message) => {
  const api = createMockApi(options)
  const vehicles = Array.from({ length: hour === '21' ? 7 : 1 }, (_, i) => 'KL01AB123' + i)
  await expect(api.createBooking({ ...request, windowId: 'nilakkal-' + date + '-' + hour, vehicles }))
    .rejects.toThrow(message)
  expect(await api.getBookings(request.phone)).toHaveLength(0)
})

test('only one of two competing reservations gets the final three spaces', async () => {
  const api = createMockApi(options)
  const last = { ...request, windowId: 'nilakkal-' + date + '-15' }
  const results = await Promise.allSettled([
    api.createBooking(last),
    api.createBooking({ ...last, idempotencyKey: 'intent-b' }),
  ])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const slots = await api.getWindows('nilakkal', date)
  expect(slots.find(slot => slot.id === last.windowId)?.remaining).toBe(0)
  expect(await api.getBookings(request.phone)).toHaveLength(1)
})

test('returned objects cannot change stored bookings or available spaces', async () => {
  const api = createMockApi(options)
  const { booking, slot } = await api.createBooking(request)
  slot.remaining = -1
  booking.vehicles.length = 0
  const [saved] = await api.getBookings('9876543210')
  expect(saved.name).toBe('Anu')
  expect(saved.vehicles[0]).toBe('KL01AB1234')
  const remaining = async () => (await api.getWindows('nilakkal', date))
    .find(item => item.id === slot.id)?.remaining
  expect(await remaining()).toBe(7)
  await api.cancelBooking(booking.id)
  await expect(api.cancelBooking(booking.id)).rejects.toThrow()
  expect(await remaining()).toBe(10)
})

test('rejects a window that starts during network latency', async () => {
  const start = Date.parse('2026-12-23T06:00:00+05:30')
  let clock = start - 100
  const api = createMockApi({
    failureRate: 0,
    now: () => clock,
    random: () => 0,
    wait: async ms => { clock += ms },
  })
  await expect(api.createBooking(request)).rejects.toThrow('already started')
  expect(await api.getBookings(request.phone)).toHaveLength(0)
})

test('replays the original receipt even when the lost response filled the window', async () => {
  const api = createMockApi({ ...options, loseBookingResponse: () => true })
  const last = { ...request, windowId: 'nilakkal-' + date + '-15' }
  await expect(api.createBooking(last)).rejects.toThrow('Confirmation was lost')
  const saved = await api.getBookings(request.phone)
  expect(saved).toHaveLength(1)
  const result = await api.createBooking(last)
  expect(result.booking).toEqual(saved[0])
  expect(result.slot.remaining).toBe(0)
  expect(await api.getBookings(request.phone)).toEqual(saved)
  const slots = await api.getWindows('nilakkal', date)
  expect(slots.find(s => s.id === last.windowId)?.remaining).toBe(0)
})

test('concurrent copies of the same intent create one record and deduct once', async () => {
  const api = createMockApi(options)
  const [first, second] = await Promise.all([api.createBooking(request), api.createBooking(request)])
  expect(second).toEqual(first)
  expect(await api.getBookings(request.phone)).toEqual([first.booking])
  const slots = await api.getWindows('nilakkal', date)
  expect(slots.find(s => s.id === request.windowId)?.remaining).toBe(7)
})

test('rejects a different payload using an existing key', async () => {
  const api = createMockApi(options)
  const { booking } = await api.createBooking(request)
  await expect(api.createBooking({ ...request, name: 'Maya' })).rejects.toThrow('different details')
  expect(await api.getBookings(request.phone)).toEqual([booking])
})

test('only one concurrent cancellation can restore the spaces', async () => {
  const api = createMockApi(options)
  const { booking } = await api.createBooking(request)
  const results = await Promise.allSettled([api.cancelBooking(booking.id), api.cancelBooking(booking.id)])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const windows = await api.getWindows('nilakkal', date)
  expect(windows.find(item => item.id === request.windowId)?.remaining).toBe(10)
})

test('the API refuses cancellation when the slot starts during the request', async () => {
  const start = Date.parse('2026-12-23T06:00:00+05:30')
  let clock = start - 400
  const api = createMockApi({ ...options, now: () => clock, random: () => 0,
    wait: async ms => { clock += ms } })
  const { booking } = await api.createBooking(request)
  await expect(api.cancelBooking(booking.id)).rejects.toThrow('already started')
  expect((await api.getBookings(request.phone))[0].status).toBe('confirmed')
  const windows = await api.getWindows('nilakkal', date)
  expect(windows.find(item => item.id === request.windowId)?.remaining).toBe(7)
})
