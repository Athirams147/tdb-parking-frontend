import { renderHook } from '@testing-library/react'
import { PDFDocument } from 'pdf-lib'
import { expect, test } from 'vitest'
import type { Booking } from '../../api/types'
import { useLanguage } from '../../i18n/translations'
import { createParkingPass, passText } from './parkingPass'

const booking: Booking = {
  id: 'TDB-7', windowId: 'nilakkal-2026-12-24-21', name: 'Anu', phone: '9876543210',
  date: '2026-12-24', start: Date.parse('2026-12-24T21:00:00+05:30'), status: 'confirmed',
  groundName: 'Nilakkal', temple: 'Sabarimala', kind: 'Car', spaces: ['C1-01'], vehicles: ['KL01AB1234'],
}

test('QR identifies the bay and midnight rollover without exposing personal details', () => {
  const text = passText(booking)
  expect(text).toContain('TDB-7')
  expect(text).toContain('C1-01')
  expect(text).toContain('21:00 - 00:00 IST (+1 day)')
  for (const value of [booking.name, booking.phone, ...booking.vehicles]) expect(text).not.toContain(value)
})

test('long reservations continue on a second page without clipping rows', async () => {
  const language = renderHook(() => useLanguage()).result.current
  const vehicles = Array.from({ length: 9 }, (_, i) => 'KL01AB123' + i)
  const spaces = vehicles.map((_, i) => 'CG-0' + (i + 1))
  const data = await createParkingPass({ ...booking, vehicles, spaces }, language)
  const pdf = await PDFDocument.load(data)
  expect(pdf.getPageCount()).toBe(2)
  expect(pdf.getPage(1).getHeight()).toBeLessThan(pdf.getPage(0).getHeight())
})
