import { parkingDates } from '../../utils/dateTime'
import { BellRing, CircleUserRound, LogOut } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { deviceStorage, duration, reminder, sessionKey, type Session } from '../../api/planner'
import type { Booking } from '../../api/types'
import { useLanguage } from '../../i18n/translations'
import { normalizePhone, validMobile } from '../../utils/validation'

interface Props {
  dialog: React.RefObject<HTMLDialogElement | null>
  session: Session | null
  onChange: (session: Session | null) => void
  busy: boolean
}

export function SessionPanel({ dialog, session, onChange, busy }: Props) {
  const { t, formatDate, formatTime } = useLanguage()
  const [error, setError] = useState<'invalid' | 'storage'>()

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const phone = normalizePhone(String(form.get('phone')))
    if (!validMobile(phone) || !/\p{L}/u.test(name)) {
      setError('invalid')
      return
    }
    const profile = { name, phone, signedIn: Date.now() }
    try {
      if (!deviceStorage()) throw new Error()
      sessionStorage.setItem(sessionKey, JSON.stringify(profile))
    } catch {
      setError('storage')
      return
    }
    dialog.current?.close()
    onChange(profile)
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d9e1db] bg-white px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <CircleUserRound aria-hidden="true" className="shrink-0 text-forest" />
        <div>
          <p className="font-semibold">{session ? session.name + ' · •••• ' + session.phone.slice(-4) : t('Plan visits to multiple temples')}</p>
          <p className="text-sm text-stone-600">{session
            ? <>{t('Signed in')} · {formatDate(parkingDates(session.signedIn)[0])} · {formatTime(session.signedIn)} {t('IST')}</>
            : t('Sign in to save trips on this device. Guest bookings clear on refresh.')}</p>
        </div>
      </div>
      {session ?
        <button className="service" disabled={busy} onClick={() => {
          sessionStorage.removeItem(sessionKey)
          onChange(null)
        }}><LogOut size={18} aria-hidden="true" />{t('Sign out')}</button>
        : <button className="primary" disabled={busy} onClick={() => dialog.current?.showModal()}>{t('Demo sign in')}</button>}
      <dialog ref={dialog} aria-labelledby="signin-heading" className="m-auto w-[min(92vw,26rem)] rounded-2xl p-6 text-forest backdrop:bg-black/50">
        <form className="grid gap-4" onSubmit={login} autoComplete="off">
          <h2 id="signin-heading" className="text-xl font-bold">{t('Demo sign in')}</h2>
          <p className="text-sm">{t('Use sample details only. Anyone with this number on this browser can open these trips. No OTP is sent.')}</p>
          <label>{t('Profile name')}<input required name="name" placeholder="Anu" /></label>
          <label>{t('Profile mobile')}<input required name="phone" type="tel" placeholder="9876543210" /></label>
          {error && <p role="alert">{error === 'storage' ? t('Could not save on this device.') : t('Enter a name and a valid Indian mobile number.')}</p>}
          <button type="submit" className="primary">{t('Sign in')}</button>
          <button type="button" className="min-h-11" onClick={() => dialog.current?.close()}>{t('Close')}</button>
        </form>
      </dialog>
    </div>
  )
}

export function TripAlerts({ trips }: { trips: Booking[] }) {
  const { t, translate, formatTime } = useLanguage()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 30000)
    window.addEventListener('focus', tick)
    return () => { clearInterval(timer); window.removeEventListener('focus', tick) }
  }, [])
  return (
    <div aria-live="polite" className="space-y-2 empty:hidden">
      {trips.map(trip => {
        const notice = reminder(trip, now)
        return notice && (
          <p key={trip.id} className="flex items-center gap-3 rounded-xl border border-gold bg-amber-50 p-3 text-sm">
            <BellRing className="shrink-0" aria-hidden="true" size={19} />
            <span><strong>{t(notice)}</strong> · {translate(trip.temple)} · {translate(trip.groundName)} · {formatTime(trip.start)} – {formatTime(trip.start + duration)} {t('IST')}</span>
          </p>
        )
      })}
    </div>
  )
}
