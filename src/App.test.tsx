import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('identifies the board and parking service through page landmarks', () => {
  render(<App />)
  expect(screen.getByRole('banner')).toHaveTextContent('Travancore Devaswom Board')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('heading', { level: 1, name: 'Pilgrim Parking' })).toBeVisible()
})
