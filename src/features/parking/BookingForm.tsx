import { useState, type FormEvent } from 'react'
import { api } from '../../api/mockApi'
import type { ParkingWindow } from '../../api/types'
import { formatDate, formatTime } from '../../utils/dateTime'
import { validate } from '../../utils/validation'

interface Props {
  slot: ParkingWindow
  ground: string
  onSuccess: (updated: ParkingWindow, reference: string) => void
  setPending: (pending: boolean) => void
  pending: boolean
}

export function BookingForm({ slot, ground, onSuccess, pending, setPending }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [vehicles, setVehicles] = useState([''])
  const [submitted, setSubmitted] = useState(false)
  const [failure, setFailure] = useState('')
  const { data, errors } = validate({ name, phone, vehicles, windowId: slot.id })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setFailure('')
    if (Object.keys(errors).length || vehicles.length > slot.remaining) return
    setPending(true)
    try {
      const result = await api.createBooking(data)
      onSuccess(result.slot, result.booking.id)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Booking failed. Please try again.')
    } finally {
      setPending(false)
    }
  }

  function feedback(key: string) {
    return submitted && errors[key]
      ? <span className="block text-sm text-red-800" id={'error-' + key}>{errors[key]}</span>
      : null
  }

  function accessibility(key: string) {
    const invalid = submitted && Boolean(errors[key])
    return { 'aria-invalid': invalid, 'aria-describedby': invalid ? 'error-' + key : undefined }
  }

  return (
    <form noValidate onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
      <div className="panel grid gap-4">
        <h2 className="text-xl font-semibold">Pilgrim details</h2>
        <div>
          <label>Full name
            <input required autoComplete="name" value={name} {...accessibility('name')}
              onChange={event => setName(event.target.value)} />
          </label>
          {feedback('name')}
        </div>
        <div>
          <label>Mobile number
            <input required type="tel" autoComplete="tel" placeholder="9876543210" value={phone}
              {...accessibility('phone')} onChange={event => setPhone(event.target.value)} />
          </label>
          {feedback('phone')}
        </div>
        <label>Number of spaces
          <select value={vehicles.length} onChange={event => {
            const count = Number(event.target.value)
            setVehicles(Array.from({ length: count }, (_, i) => vehicles[i] ?? ''))
          }}>
            {Array.from({ length: slot.remaining }, (_, i) => <option key={i}>{i + 1}</option>)}
          </select>
        </label>
        {vehicles.map((vehicle, i) => (
          <div key={i}>
            <label>Vehicle registration {i + 1}
              <input required value={vehicle} autoCapitalize="characters" placeholder="KL 01 AB 1234"
                {...accessibility(String(i))}
                onChange={event => setVehicles(vehicles.map((v, j) => j === i ? event.target.value : v))} />
            </label>
            {feedback(String(i))}
          </div>
        ))}
      </div>
      <aside className="panel space-y-3">
        <h2 className="text-xl font-semibold">Booking summary</h2>
        <p className="font-semibold text-forest">{ground}</p>
        <p>{formatDate(slot.date)} · {formatTime(slot.start)} IST</p>
        <p>Spaces requested: {vehicles.length}</p>
        {submitted && Object.keys(errors).length > 0 && <p role="alert">Check the highlighted fields.</p>}
        {failure && <p role="alert">{failure}</p>}
        <button className="primary w-full" type="submit" disabled={pending}>
          {pending ? 'Booking…' : failure ? 'Retry booking' : 'Book parking'}
        </button>
      </aside>
    </form>
  )
}
