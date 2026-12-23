import { floorLabel } from '../../api/spaces'
import { currentSession, duration } from '../../api/planner'
import { UserRound, TicketCheck, MapPin, CalendarDays, CarFront } from 'lucide-react'
import { useLanguage } from '../../i18n/translations'
import { useRef, useState, type FormEvent } from 'react'
import { api } from '../../api/mockApi'
import type { VehicleKind, ParkingWindow } from '../../api/types'
import { validate } from '../../utils/validation'

interface Props {
  kind: VehicleKind
  spaces: string[]
  slot: ParkingWindow
  ground: string
  onSuccess: (updated: ParkingWindow, reference: string, bays: string[]) => void
  setPending: (pending: boolean) => void
  pending: boolean
}

export function BookingForm({ kind, spaces, slot, ground, onSuccess, pending, setPending }: Props) {
  const { t, translate, formatTime, formatDate } = useLanguage()
  const [session] = useState(currentSession)
  const [name, setName] = useState(session?.name ?? '')
  const [phone, setPhone] = useState(session?.phone ?? '')
  const [inputs, setVehicles] = useState([''])
  const manual = spaces.length > 0
  const vehicles = manual ? spaces.map((_, i) => inputs[i] ?? '') : inputs
  const [submitted, setSubmitted] = useState(false)
  const [failure, setFailure] = useState<{ payload: string; message: string }>()
  const locked = useRef(false)
  const intent = useRef<{ payload: string; key: string } | null>(null)
  const { data, errors } = validate({ name, phone, vehicles, kind, spaces: manual ? spaces : undefined, windowId: slot.id })
  const payload = JSON.stringify(data)
  const retry = failure?.payload === payload

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current) return
    setSubmitted(true)
    if (Object.keys(errors).length || vehicles.length > slot.remaining) return
    setFailure(undefined)
    locked.current = true
    setPending(true)
    try {
      if (intent.current?.payload !== payload) {
        intent.current = { payload, key: crypto.randomUUID() }
      }
      const result = await api.createBooking({ ...data, idempotencyKey: intent.current.key })
      onSuccess(result.slot, result.booking.id, result.booking.spaces ?? [])
    } catch (error) {
      setFailure({ payload, message: error instanceof Error ? error.message : 'Booking failed. Please try again.' })
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  function feedback(key: string) {
    return submitted && errors[key]
      ? <span className="block text-sm text-red-800" id={'error-' + key}>{translate(errors[key])}</span>
      : null
  }

  function accessibility(key: string) {
    const invalid = submitted && Boolean(errors[key])
    return { 'aria-invalid': invalid, 'aria-describedby': invalid ? 'error-' + key : undefined }
  }

  return (
    <form noValidate onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
      <div className="panel grid gap-4 sm:grid-cols-2">
        <h2 id="parking-details" tabIndex={-1} className="section-title sm:col-span-2"><UserRound aria-hidden="true" />{t('Pilgrim details')}</h2>
        <div>
          <label>{t('Full name')}
            <input required autoComplete="name" value={name} {...accessibility('name')}
              onChange={event => setName(event.target.value)} />
          </label>
          {feedback('name')}
        </div>
        <div>
          <label>{t('Mobile number')}
            <input required readOnly={Boolean(session)} type="tel" autoComplete="tel" placeholder="9876543210" value={phone}
              {...accessibility('phone')} onChange={event => setPhone(event.target.value)} />
          </label>
          {feedback('phone')}
        </div>
        <label>{t('Number of spaces')}
          <select disabled={manual} value={vehicles.length} onChange={event => {
            const count = Number(event.target.value)
            setVehicles(Array.from({ length: count }, (_, i) => vehicles[i] ?? ''))
          }}>
            {Array.from({ length: slot.remaining }, (_, i) => <option key={i}>{i + 1}</option>)}
          </select>
        </label>
        {vehicles.map((vehicle, i) => (
          <div key={i}>
            <label>{t('Vehicle registration')} {i + 1}{manual && ' · ' + spaces[i]}
              <input required value={vehicle} autoCapitalize="characters" placeholder="KL 01 AB 1234"
                {...accessibility(String(i))}
                onChange={event => setVehicles(vehicles.map((v, j) => j === i ? event.target.value : v))} />
            </label>
            {feedback(String(i))}
          </div>
        ))}
      </div>
      <aside className="panel summary space-y-4">
        <h2 className="section-title"><TicketCheck aria-hidden="true" />{t('Booking summary')}</h2>
        <p className="place"><MapPin aria-hidden="true" />{ground}</p>
        <p><CalendarDays aria-hidden="true" />{formatDate(slot.date)} · {formatTime(slot.start)} – {formatTime(slot.start + duration)} {t('IST')}</p>
        <p>{t(kind)} · {manual ? t(floorLabel(spaces[0])) + ' · ' + spaces.join(', ') : t('Automatic allocation')}</p>
        <p><CarFront aria-hidden="true" />{t('Spaces requested')}: {vehicles.length}</p>
        {submitted && Object.keys(errors).length > 0 && <p role="alert">{t('Check the highlighted fields.')}</p>}
        {failure && <p role="alert">{retry ? translate(failure.message) :
          t('Details changed. Submitting will start a new booking. Restore the previous details to retry.')}</p>}
        {pending && <p role="status">{t('Reserving your parking spaces. Please wait.')}</p>}
        <button className="primary w-full" type="submit" disabled={pending}>
          {pending ? t('Booking…') : retry ? t('Retry booking') : t('Book parking')}
        </button>
      </aside>
    </form>
  )
}
