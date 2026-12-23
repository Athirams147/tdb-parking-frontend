import { BookingShare } from '../parking/CopyLink'
import { DownloadPass } from './DownloadPass'
import { MapPin } from 'lucide-react'
import { VehicleArt } from '../parking/VehicleArt'
import { floorLabel } from '../../api/spaces'
import { duration } from '../../api/planner'
import { useLanguage } from '../../i18n/translations'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../../api/mockApi'
import type { Booking } from '../../api/types'
import { normalizePhone, validMobile } from '../../utils/validation'

interface Props {
  trips?: Booking[]
  busy: boolean
  changePending: (delta: number) => void
}

function BookingCard({ booking, changePending, signedIn }: {
  signedIn: boolean
  booking: Booking
  changePending: Props['changePending']
}) {
  const { t, translate, malayalam, formatTime, formatDate } = useLanguage()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState(booking.status)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(() => booking.start <= Date.now())
  const locked = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const cancelled = status === 'cancelled'

  useEffect(() => {
    if (started || cancelled) return
    const timer = setTimeout(() => setStarted(true), Math.max(0, booking.start - Date.now()))
    return () => clearTimeout(timer)
  }, [started, cancelled, booking.start])

  async function cancel() {
    if (locked.current || cancelled) return
    if (booking.start <= Date.now()) {
      setStarted(true)
      return
    }
    locked.current = true
    heading.current?.focus()
    setConfirming(false)
    setPending(true)
    changePending(1)
    try {
      await api.cancelBooking(booking.id)
      setStatus('cancelled')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Please try again.')
    } finally {
      // Removing the pending overlay restores only this card on failure.
      setPending(false)
      changePending(-1)
      locked.current = false
    }
  }

  return (
    <article className="panel booking-card" aria-labelledby={booking.id}>
      <div className="trip-art" aria-hidden="true">
        <VehicleArt kind={booking.kind ?? 'Car'} />
      </div>
      <div className="trip-details">
        <h3 ref={heading} tabIndex={-1} id={booking.id}>
          <span className="place"><MapPin size={16} aria-hidden="true" />
            {translate(booking.temple)}{booking.temple !== booking.groundName && ' · ' + translate(booking.groundName)}
          </span>
          <small>{booking.id}</small>
        </h3>
        <p>{formatDate(booking.date)} · {formatTime(booking.start)} {t('IST')} – {formatTime(booking.start + duration)}</p>
        <p className="text-stone-600">
          {t(booking.kind ?? 'Car')} · {booking.vehicles.join(', ')}
          {booking.spaces?.map(id => <strong key={id}> · {t(floorLabel(id))} {id}</strong>)}
        </p>
      </div>
      <div className="trip-actions">
        <p role="status" className={cancelled || pending ? 'inactive' : 'active'}>
          {pending ? t('Cancelled · update pending') : cancelled ? t('Cancelled') : t('Confirmed')}
        </p>
      </div>
      {(!cancelled && !pending) && <div className="trip-toolbar">
        {!confirming && <>
          {signedIn && <DownloadPass booking={booking} />}
          <BookingShare booking={booking} />
        </>}
      {error && <p role="alert">{t('Cancellation failed for')} {booking.id}. {translate(error)}</p>}
      {!cancelled && !pending && (started
        ? <p>{t('This parking window has started and can no longer be cancelled.')}</p>
        : (
          <div className="trip-cancel space-y-2">
            {confirming && <p id={'confirm-' + booking.id}>{malayalam
              ? booking.id + ' റദ്ദാക്കി എല്ലാ പാർക്കിങ് ഇടങ്ങളും ഒഴിവാക്കണോ?'
              : 'Cancel ' + booking.id + ' and release all its parking spaces?'}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-expanded={confirming} aria-describedby={booking.id}
                className={confirming ? 'primary' : 'min-h-11 rounded-lg px-3 font-semibold text-red-800 hover:bg-red-50'}
                onClick={() => { setError(''); setConfirming(!confirming) }}>
                {confirming ? t('Keep booking') : t('Cancel booking')}
              </button>
              {confirming && <button type="button" className="min-h-11 px-3 font-semibold text-red-800"
                aria-describedby={'confirm-' + booking.id} onClick={cancel}>{t('Confirm cancellation')}</button>}
            </div>
          </div>
        ))}
      </div>}
    </article>
  )
}

export function MyBookings({ trips, busy, changePending }: Props) {
  const { t, translate } = useLanguage()
  const [phone, setPhone] = useState('')
  const [results, setResults] = useState<Booking[]>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const request = useRef(0)
  const digits = normalizePhone(phone)

  function clearResults() {
    request.current++
    setResults(undefined)
    setError('')
    setLoading(false)
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || loading) return
    clearResults()
    if (!validMobile(digits)) {
      setError('Enter a 10-digit Indian mobile number starting with 6–9, optionally prefixed by +91.')
      return
    }
    const current = request.current
    setLoading(true)
    try {
      const list = await api.getBookings(digits)
      if (current === request.current) setResults(list)
    } catch {
      if (current === request.current) setError('Could not load bookings. Search again to retry.')
    } finally {
      if (current === request.current) setLoading(false)
    }
  }

  return (
    <section aria-labelledby="my-bookings" className="space-y-3">
      <h2 id="my-bookings" className="text-xl font-semibold">{t('My Bookings')}</h2>
      {!trips && <form onSubmit={search} noValidate className="panel lookup flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="grow">{t('Mobile number')}
          <input type="tel" required autoComplete="tel" value={phone} disabled={busy}
            aria-invalid={Boolean(error && !validMobile(digits))}
            aria-describedby={error ? 'lookup-error' : undefined}
            onChange={event => { clearResults(); setPhone(event.target.value) }} />
        </label>
        <button type="submit" className="primary" disabled={busy || loading}>{t('Search bookings')}</button>
      </form>}
      {trips?.length === 0 && <p role="status">{t('No saved trips yet.')}</p>}
      {loading && <p role="status">{t('Looking up bookings…')}</p>}
      {error && <p id="lookup-error" role="alert">{translate(error)}</p>}
      {results?.length === 0 && <p role="status">{t('No bookings found for this number.')}</p>}
      {(trips ?? results)?.map(booking => (
        <BookingCard signedIn={Boolean(trips)} key={booking.id} booking={booking} changePending={changePending} />
      ))}
    </section>
  )
}
