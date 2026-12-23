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
  localStorage.removeItem('language')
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

async function fillBooking() {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: /6:00 am.*10 remaining/i }))
  await user.type(screen.getByLabelText('Full name'), 'Anu')
  await user.type(screen.getByLabelText('Mobile number'), '+91 9876543210')
  await user.selectOptions(screen.getByLabelText('Number of spaces'), '2')
  await user.type(screen.getByLabelText('Vehicle registration 1'), 'kl-01 ab 1234')
  await user.type(screen.getByLabelText('Vehicle registration 2'), 'KL01AB1235')
  return { user, button: screen.getByRole('button', { name: 'Book parking' }) }
}

test('double-clicking while the API is pending creates exactly one booking', async () => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const store = createMockApi({ failureRate: 0, wait: () => gate })
  vi.mocked(api.createBooking).mockImplementation(store.createBooking)
  const { user, button } = await fillBooking()
  await user.dblClick(button)
  expect(button).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent('Reserving')
  expect(api.createBooking).toHaveBeenCalledTimes(1)
  release()
  expect(await screen.findByText(/Booking confirmed/)).toBeVisible()
  expect(await store.getBookings('9876543210')).toHaveLength(1)
})

test('blocks repeated submit events before React renders the pending state', async () => {
  const { button } = await fillBooking()
  const form = button.closest('form')
  if (!form) throw new Error('Booking form missing')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  expect(api.createBooking).toHaveBeenCalledTimes(1)
  expect(screen.getByText(/Booking confirmed/)).toBeVisible()
})

test('preserves all inputs and recovers a lost response using the same key', async () => {
  const store = createMockApi({
    failureRate: 0, wait: async () => {}, loseBookingResponse: () => true,
  })
  const submit = vi.mocked(api.createBooking).mockImplementation(store.createBooking)
  const { user, button } = await fillBooking()
  await user.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Confirmation was lost')
  expect(screen.getByLabelText('Full name')).toHaveValue('Anu')
  expect(screen.getByLabelText('Mobile number')).toHaveValue('+91 9876543210')
  expect(screen.getByLabelText('Number of spaces')).toHaveValue('2')
  expect(screen.getByLabelText('Vehicle registration 1')).toHaveValue('kl-01 ab 1234')
  expect(screen.getByLabelText('Vehicle registration 2')).toHaveValue('KL01AB1235')
  await user.click(screen.getByRole('button', { name: 'Retry booking' }))
  expect(await screen.findByText(/Booking confirmed/)).toHaveTextContent('TDB-1')
  expect(submit.mock.calls[0][0].idempotencyKey).toBeTruthy()
  expect(submit.mock.calls[1][0].idempotencyKey).toBe(submit.mock.calls[0][0].idempotencyKey)
  expect(await store.getBookings('9876543210')).toHaveLength(1)
  expect(screen.getByRole('button', { name: /6:00 am.*8 remaining/i })).toBeVisible()
})

test('formatting changes keep the key but changing the pilgrim starts a new intent', async () => {
  const submit = vi.mocked(api.createBooking)
    .mockRejectedValueOnce(new Error('Offline')).mockRejectedValueOnce(new Error('Offline'))
  const { user, button } = await fillBooking()
  await user.click(button)
  await user.type(screen.getByLabelText('Full name'), ' ')
  await user.click(button)
  await user.type(screen.getByLabelText('Full name'), 'Jose')
  expect(button).toHaveAccessibleName('Book parking')
  expect(screen.getByRole('alert')).toHaveTextContent('start a new booking')
  await user.click(button)
  expect(await screen.findByText(/Booking confirmed/)).toBeVisible()
  const keys = submit.mock.calls.map(([data]) => data.idempotencyKey)
  expect(keys[1]).toBe(keys[0])
  expect(keys[2]).not.toBe(keys[0])
})


test('switches labels and IST dates, translates validation and restores Malayalam', async () => {
  const user = userEvent.setup()
  const view = render(<App />)
  await user.click(await screen.findByRole('button', { name: /6:00 am.*10 remaining/i }))
  await user.type(screen.getByLabelText('Full name'), 'Anu')
  await user.click(screen.getByRole('button', { name: 'മലയാളം' }))
  expect(document.documentElement.lang).toBe('ml')
  expect(screen.getByLabelText('മുഴുവൻ പേര്')).toHaveValue('Anu')
  expect(screen.getByLabelText('പാർക്കിങ് സ്ഥലം')).toHaveDisplayValue('നിലയ്ക്കൽ')
  const date = new Intl.DateTimeFormat('ml-IN', {
    timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }).format(Date.now())
  expect(screen.getByLabelText('പാർക്കിങ് തീയതി')).toHaveDisplayValue(date)
  await user.click(screen.getByRole('button', { name: 'പാർക്കിങ് ബുക്ക് ചെയ്യുക' }))
  const mobile = screen.getByLabelText('മൊബൈൽ നമ്പർ')
  expect(mobile).toBeInvalid()
  expect(mobile).toHaveAccessibleDescription(/അക്ക നമ്പർ/)
  expect(localStorage.getItem('language')).toBe('ml')
  view.unmount()
  render(<App />)
  expect(await screen.findByLabelText('പാർക്കിങ് സ്ഥലം')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'English' }))
  expect(document.documentElement.lang).toBe('en')
  expect(screen.getByLabelText('Parking date')).toBeVisible()
})

test('books with the keyboard alone and focuses the live confirmation heading', async () => {
  const user = userEvent.setup()
  render(<App />)
  const slot = await screen.findByRole('button', { name: /6:00 am.*10 remaining/i })
  async function tabTo(target: HTMLElement) {
    for (let i = 0; i < 20 && target !== document.activeElement; i++) await user.tab()
    expect(target).toHaveFocus()
  }
  await tabTo(screen.getByLabelText('Parking ground'))
  await user.tab()
  expect(screen.getByLabelText('Parking date')).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: /Car.*Four-wheeler/i })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: /Bike.*Two-wheeler/i })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: /Bus.*Large vehicle/i })).toHaveFocus()
  await user.tab()
  expect(slot).toHaveFocus()
  await user.keyboard(' ')
  await tabTo(screen.getByLabelText('Full name'))
  await user.keyboard('Anu{Tab}')
  expect(screen.getByLabelText('Mobile number')).toHaveFocus()
  await user.keyboard('9876543210{Tab}')
  expect(screen.getByLabelText('Number of spaces')).toHaveFocus()
  await user.tab()
  expect(screen.getByLabelText('Vehicle registration 1')).toHaveFocus()
  await user.keyboard('KL01AB1234{Tab}')
  expect(screen.getByRole('button', { name: 'Book parking' })).toHaveFocus()
  await user.keyboard('{Enter}')
  const heading = await screen.findByRole('heading', { name: /Booking confirmed/ })
  expect(heading).toHaveFocus()
  expect(screen.getByRole('status')).toContainElement(heading)
})


test('WhatsApp drafts follow the current filters and exclude personal details', async () => {
  history.replaceState(null, '', '/?ground=nilakkal&date=2026-12-26&phone=9876543210#Anu')
  const user = userEvent.setup()
  render(<App />)
  const link = await screen.findByRole<HTMLAnchorElement>('link', { name: 'Share on WhatsApp' })
  const draft = new URL(link.href)
  expect(draft.origin).toBe('https://wa.me')
  expect(draft.searchParams.get('text')).toBe(
    'Nilakkal parking for this Saturday (26 December 2026)\n' +
    location.origin + '/?ground=nilakkal&date=2026-12-26',
  )
  await user.selectOptions(screen.getByLabelText('Parking ground'), 'pamba')
  await user.selectOptions(screen.getByLabelText('Parking date'), '2026-12-27')
  await user.click(screen.getByRole('button', { name: 'മലയാളം' }))
  const localized = screen.getByRole<HTMLAnchorElement>('link', { name: 'WhatsApp വഴി പങ്കിടുക' })
  const text = new URL(localized.href).searchParams.get('text')
  expect(text).toContain('പമ്പ')
  expect(text).toContain('ground=pamba&date=2026-12-27')
  expect(text).not.toContain('9876543210')
})
