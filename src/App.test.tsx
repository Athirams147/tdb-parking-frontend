import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, createMockApi } from './api/mockApi'
import App from './App'

beforeEach(() => {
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
