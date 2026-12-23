import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../../App'
import { api, createMockApi } from '../../api/mockApi'
import type { Booking } from '../../api/types'

const phone = '9876543210'
const details = { windowId: 'nilakkal-2026-12-23-06', name: 'Anu', phone,
  vehicles: ['KL01AB1234'], idempotencyKey: 'one' }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((accept, fail) => { resolve = accept; reject = fail })
  return { promise, resolve, reject }
}

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-23T05:00:00+05:30'))
})

afterEach(() => vi.restoreAllMocks())

async function setup() {
  const store = createMockApi({ failureRate: 0, wait: async () => {} })
  const { booking } = await store.createBooking(details)
  vi.spyOn(api, 'getGrounds').mockImplementation(store.getGrounds)
  vi.spyOn(api, 'getWindows').mockImplementation(store.getWindows)
  const lookup = vi.spyOn(api, 'getBookings').mockImplementation(store.getBookings)
  const cancel = vi.spyOn(api, 'cancelBooking').mockImplementation(store.cancelBooking)
  const user = userEvent.setup()
  render(<App />)
  await screen.findByRole('button', { name: /6:00 am.*9 remaining/i })
  await user.click(screen.getByRole('button', { name: 'My Bookings' }))
  const field = screen.getByLabelText('Mobile number')
  const search = screen.getByRole('button', { name: 'Search bookings' })
  async function find(value = phone) {
    await user.clear(field)
    await user.type(field, value)
    await user.click(search)
  }
  return { user, store, cancel, lookup, booking, field, find, search }
}

test('confirms first, shows pending cancellation, and refreshes availability on return', async () => {
  const { user, store, cancel, find } = await setup()
  const gate = deferred<void>()
  cancel.mockImplementationOnce(async id => { await gate.promise; return store.cancelBooking(id) })
  await find('+91 ' + phone)
  expect(screen.getByRole('article')).toHaveAccessibleName(/Nilakkal.*TDB-1/)
  expect(screen.getByText(/Wed, 23 Dec, 2026.*6:00 am IST/i)).toBeVisible()
  expect(screen.getByText(/KL01AB1234/)).toBeVisible()
  await user.click(screen.getByText('Cancel booking'))
  expect(cancel).not.toHaveBeenCalled()
  await user.click(screen.getByText('Keep booking'))
  expect(screen.getByText('Confirmed')).toBeVisible()
  await user.click(screen.getByText('Cancel booking'))
  await user.dblClick(screen.getByText('Confirm cancellation'))
  expect(screen.getByRole('status')).toHaveTextContent(/Cancelled.*pending/)
  expect(cancel).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Cancel booking')).toBeNull()
  gate.resolve()
  expect(await screen.findByText('Cancelled')).toBeVisible()
  await user.click(screen.getByText('Find parking'))
  expect(await screen.findByRole('button', { name: /6:00 am.*10 remaining/i })).toBeVisible()
})

test('a late failure restores only its own record', async () => {
  const { user, store, cancel, find } = await setup()
  await store.createBooking({ ...details, vehicles: ['KL01AB1235'], idempotencyKey: 'two' })
  const first = deferred<Booking>()
  cancel.mockReturnValueOnce(first.promise)
  await find()
  const a = within(screen.getByRole('article', { name: /TDB-1/ }))
  const b = within(screen.getByRole('article', { name: /TDB-2/ }))
  for (const card of [a, b]) {
    await user.click(card.getByText('Cancel booking'))
    await user.click(card.getByText('Confirm cancellation'))
  }
  expect(a.getByRole('status')).toHaveTextContent(/Cancelled.*pending/)
  expect(b.getByText('Cancelled')).toBeVisible()
  first.reject(new Error('Offline'))
  expect(await a.findByRole('alert')).toHaveTextContent('Cancellation failed')
  expect(a.getByText('Confirmed')).toBeVisible()
  expect(b.getByText('Cancelled')).toBeVisible()
})

test('started booking explains the restriction and has no cancel action', async () => {
  const { find } = await setup()
  vi.mocked(Date.now).mockReturnValue(Date.parse('2026-12-23T00:30Z'))
  await find()
  expect(screen.getByText(/window has started/)).toBeVisible()
  expect(screen.queryByText('Cancel booking')).toBeNull()
})

test('invalid numbers, failed lookup, retry and stale phone results', async () => {
  const { user, field, find, lookup, booking, search } = await setup()
  await find('123')
  expect(field).toBeInvalid()
  expect(lookup).not.toHaveBeenCalled()
  lookup.mockRejectedValueOnce(new Error('Offline'))
  await find()
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load')
  await user.click(search)
  expect(screen.getByRole('article')).toBeVisible()
  await user.clear(field)
  expect(screen.queryByRole('article')).toBeNull()
  const late = deferred<Booking[]>()
  lookup.mockReturnValueOnce(late.promise)
  await find()
  expect(screen.getByRole('status')).toHaveTextContent('Looking up')
  await find('9876543211')
  await act(async () => late.resolve([booking]))
  expect(screen.getByText(/No bookings/)).toBeVisible()
  expect(screen.queryByRole('article')).toBeNull()
})


test('each booking shares its own public location and date without personal data', async () => {
  const { store, user, find } = await setup()
  await store.createBooking({ ...details, windowId: 'vai-west-2026-12-24-12', idempotencyKey: 'two' })
  await find()
  const second = within(screen.getByRole('article', { name: /TDB-2/ }))
  await user.click(second.getByRole('button', { name: /Copy link/ }))
  const url = location.origin + '/?ground=vai-west&date=2026-12-24'
  expect(await navigator.clipboard.readText()).toBe(url)
  const link = second.getByRole<HTMLAnchorElement>('link', { name: /WhatsApp/ })
  const draft = new URL(link.href).searchParams.get('text')
  expect(draft).toContain('Vaikom · West Gate')
  expect(draft).toMatch(/12:00 pm.*3:00 pm IST/i)
  expect(draft).toContain(url)
  expect(draft).not.toMatch(/9876543210|KL01AB1234|Anu|TDB-2/)
  await user.click(screen.getByRole('button', { name: 'Copy link TDB-1' }))
  expect(await navigator.clipboard.readText()).toBe(location.origin + '/?ground=nilakkal&date=2026-12-23')
})
