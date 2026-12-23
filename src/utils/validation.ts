import type { BookingRequest } from '../api/types'

export const normalizePhone = (phone: string) => phone.trim().replace(/^\+91\s*/, '')

export const validMobile = (digits: string) => /^[6-9]\d{9}$/.test(digits)

export function validate(request: BookingRequest) {
  const name = request.name.trim()
  const phone = normalizePhone(request.phone)
  const vehicles = request.vehicles.map(value => value.toUpperCase().replace(/[\s-]/g, ''))
  const errors: Record<string, string> = {}
  if (!/\p{L}/u.test(name)) errors.name = 'Enter a name containing letters.'
  if (!validMobile(phone)) errors.phone = 'Enter 10 digits starting with 6–9, optionally prefixed by +91.'
  if (!vehicles.length) errors.spaces = 'Add at least one vehicle.'
  vehicles.forEach((plate, i) => {
    if (!/^(?:[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/.test(plate)) {
      errors[i] = 'Use a registration such as KL 01 AB 1234 or 24 BH 1234 AA.'
    } else if (vehicles.indexOf(plate) !== i) {
      errors[i] = 'Each vehicle must have a different registration.'
    }
  })
  return { errors, data: { windowId: request.windowId, name, phone, vehicles,
    kind: request.kind ?? 'Car', spaces: request.spaces?.slice() } }
}
