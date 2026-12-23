import { StrictMode } from 'react'
import type { ParkingWindow } from './api/types'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, createMockApi } from './api/mockApi'
import App from './App'

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-23T05:00:00+05:30'))
  const store = createMockApi({ failureRate: 0, wait: async () => {} })
  vi.spyOn(api, 'getGrounds').mockImplementation(store.getGrounds)
  vi.spyOn(api, 'getWindows').mockImplementation(store.getWindows)
  vi.spyOn(api, 'createBooking').mockImplementation(store.createBooking)
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('identifies the board and parking service through page landmarks', async () => {
  render(<App />)
  expect(screen.getByRole('banner')).toHaveTextContent('Travancore Devaswom Board')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { level: 1, name: 'Pilgrim Parking' })).toBeVisible()
  await main.findByRole('button', { name: /Full/ })
})

test('started and full slots cannot be selected', async () => {
  render(<App />)
  expect(await screen.findByRole('button', { name: /Started/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: /Full/ })).toBeDisabled()
})

test('limits quantity to ten and displays seven after booking three vehicles', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /6:00 am.*10 remaining/i }))
  const spaces = screen.getByLabelText('Number of spaces')
  expect(within(spaces).getAllByRole('option')).toHaveLength(10)
  expect(within(spaces).queryByRole('option', { name: '11' })).toBeNull()
  await user.selectOptions(spaces, '3')
  await user.type(screen.getByLabelText('Full name'), 'Anu')
  await user.type(screen.getByLabelText('Mobile number'), '+91 9876543210')
  for (const i of [1, 2, 3]) {
    await user.type(screen.getByLabelText('Vehicle registration ' + i), 'KL01AB123' + i)
  }
  await user.click(screen.getByRole('button', { name: 'Book parking' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Booking confirmed')
  expect(screen.getByRole('button', { name: /6:00 am.*7 remaining/i })).toBeEnabled()
})

test('blocks blank names, bad phone numbers and normalized duplicate registrations', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /3 remaining/ }))
  await user.selectOptions(screen.getByLabelText('Number of spaces'), '2')
  await user.type(screen.getByLabelText('Mobile number'), '123')
  await user.type(screen.getByLabelText('Vehicle registration 1'), 'kl-01 ab 1234')
  await user.type(screen.getByLabelText('Vehicle registration 2'), 'KL01AB1234')
  await user.click(screen.getByRole('button', { name: 'Book parking' }))
  expect(screen.getByLabelText('Full name')).toBeInvalid()
  expect(screen.getByLabelText('Mobile number')).toBeInvalid()
  expect(screen.getByText(/different registration/)).toBeVisible()
  expect(api.createBooking).not.toHaveBeenCalled()
})

test('retries a failed load and shows an empty day', async () => {
  vi.mocked(api.getWindows).mockRejectedValueOnce(new Error()).mockResolvedValueOnce([])
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading parking grounds')
  await user.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByText(/No time slots/)).toBeVisible()
})

function controlledWindows() {
  let resolve!: (slots: ParkingWindow[]) => void
  let reject!: (error: Error) => void
  const promise = new Promise<ParkingWindow[]>((accept, fail) => {
    resolve = accept
    reject = fail
  })
  return { promise, resolve, reject }
}

test.each(['success', 'failure'])('ignores a late Nilakkal %s after Pamba loads', async outcome => {
  const user = userEvent.setup()
  const a = controlledWindows()
  const b = controlledWindows()
  const requests = vi.mocked(api.getWindows)
  requests.mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise)
  const slot = {
    date: '2026-12-23', start: Date.parse('2026-12-23T12:00:00+05:30'), capacity: 20,
  }

  render(<StrictMode><App /></StrictMode>)
  const ground = await screen.findByLabelText('Parking ground')
  expect(requests).toHaveBeenNthCalledWith(1, 'nilakkal', slot.date)
  await user.selectOptions(ground, 'pamba')
  expect(requests).toHaveBeenNthCalledWith(2, 'pamba', slot.date)
  expect(screen.getByRole('status')).toHaveTextContent('Loading time slots')
  await act(async () => b.resolve([{ ...slot, id: 'b', groundId: 'pamba', remaining: 13 }]))
  expect(screen.getByRole('button', { name: /13 remaining/ })).toBeVisible()

  await act(async () => {
    if (outcome === 'success') a.resolve([{ ...slot, id: 'a', groundId: 'nilakkal', remaining: 4 }])
    else a.reject(new Error('Late failure'))
  })
  expect(ground).toHaveValue('pamba')
  expect(screen.getByRole('button', { name: /13 remaining/ })).toBeVisible()
  expect(screen.queryByText('4 remaining')).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(requests).toHaveBeenCalledTimes(2)
  expect(api.getGrounds).toHaveBeenCalledTimes(1)
})

test('opens a shared selection, copies only filters and restores it on remount', async () => {
  const user = userEvent.setup()
  const search = '?ground=pamba&date=2026-12-24'
  history.replaceState(null, '', '/' + search + '&phone=9876543210#name')
  const view = render(<App />)
  await user.click(await screen.findByRole('button', { name: /6:00 am.*10 remaining/i }))
  await user.type(screen.getByLabelText('Full name'), 'Anu')
  await user.click(screen.getByRole('button', { name: 'Copy link' }))
  expect(await navigator.clipboard.readText()).toBe(location.origin + '/' + search)
  expect(location.href).toBe(location.origin + '/' + search)
  expect(api.getWindows).toHaveBeenCalledTimes(1)
  view.unmount()
  render(<App />)
  expect(await screen.findByLabelText('Parking ground')).toHaveValue('pamba')
  expect(screen.getByLabelText('Parking date')).toHaveValue('2026-12-24')
  await screen.findByRole('button', { name: /Full/ })
  expect(api.getWindows).toHaveBeenLastCalledWith('pamba', '2026-12-24')
})

test.each([
  ['unknown', '2026-12-24', 'nilakkal', '2026-12-24'],
  ['pamba', 'invalid', 'pamba', '2026-12-23'],
  ['unknown', '2027-01-01', 'nilakkal', '2026-12-23'],
])('repairs ground %s and date %s in place', async (id, day, ground, date) => {
  history.replaceState(null, '', '/?ground=' + id + '&date=' + day)
  const length = history.length
  render(<App />)
  await screen.findByRole('button', { name: /Full/ })
  expect(location.search).toBe('?ground=' + ground + '&date=' + date)
  expect(history.length).toBe(length)
  expect(api.getWindows).toHaveBeenCalledExactlyOnceWith(ground, date)
})

async function navigate(direction: 'back' | 'forward') {
  await act(async () => {
    const changed = new Promise<void>(resolve => {
      window.addEventListener('popstate', () => resolve(), { once: true })
    })
    history[direction]()
    await changed
  })
}

test('Back and Forward restore filters and discard the old window selection', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /3 remaining/ }))
  expect(screen.getByLabelText('Full name')).toBeVisible()
  const ground = screen.getByLabelText('Parking ground')
  const date = screen.getByLabelText('Parking date')
  await user.selectOptions(ground, 'pamba')
  expect(screen.queryByLabelText('Full name')).toBeNull()
  await user.selectOptions(date, '2026-12-24')
  expect(location.search).toBe('?ground=pamba&date=2026-12-24')
  await navigate('back')
  expect(ground).toHaveValue('pamba')
  expect(date).toHaveValue('2026-12-23')
  await navigate('back')
  expect(ground).toHaveValue('nilakkal')
  await navigate('forward')
  expect(ground).toHaveValue('pamba')
  await navigate('forward')
  expect(date).toHaveValue('2026-12-24')
  expect(api.getWindows).toHaveBeenCalledTimes(7)
})
