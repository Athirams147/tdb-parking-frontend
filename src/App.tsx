import { DownloadPass } from './features/bookings/DownloadPass'
import { reveal } from './utils/reveal'
import { floorLabel } from './api/spaces'
import { SpacePicker, VehiclePicker } from './features/parking/SpacePicker'
import type { VehicleKind } from './api/types'
import { duration } from './api/planner'
import { currentSession } from './api/planner'
import { SessionPanel, TripAlerts } from './features/bookings/SessionPanel'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { SquareParking, Languages, Tickets, MapPin } from 'lucide-react'
import { api } from './api/mockApi'
import type { Booking, Ground, ParkingWindow } from './api/types'
import { GroundSelector } from './features/parking/GroundSelector'
import { WindowList } from './features/parking/WindowList'
import { BookingForm } from './features/parking/BookingForm'
import { useList, useWindows } from './hooks/useWindows'
import { LanguageContext, useLanguage, type Language } from './i18n/translations'
import { useFilters } from './hooks/useFilters'
import { CopyLink } from './features/parking/CopyLink'
import { MyBookings } from './features/bookings/MyBookings'

function RequestState({ error, retry, label }: { error: string; retry: () => void; label: string }) {
  const { t } = useLanguage()
  return error ? (
    <div role="alert">{t('Unable to load parking information.')} <button className="primary" onClick={retry}>{t('Retry')}</button></div>
  ) : <p role="status">{label}</p>
}

function ParkingDay({ kind, signedIn, login, trips, ground, date, pending, setPending }: {
  kind: VehicleKind
  signedIn: boolean
  login: () => void
  trips: Booking[]
  ground: Ground
  date: string
  pending: boolean
  setPending: (value: boolean) => void
}) {
  const { items, setItems, error, retry } = useWindows(ground.id, date, kind)
  // A slow vehicle lookup may initially leave too little page height to scroll.
  useEffect(() => {
    const target = document.getElementById('parking-times')
    if ((items || error) && target && document.activeElement === target) {
      target.scrollIntoView?.({ block: 'start', behavior: 'instant' })
    }
  }, [items, error])
  const [spaces, setSpaces] = useState<string[]>([])
  useEffect(() => {
    if (signedIn && spaces.length) reveal('parking-details')
  }, [signedIn, spaces])
  const [selected, setSelected] = useState('')
  const { t, translate, formatTime } = useLanguage()
  const [success, setSuccess] = useState<{ slot: ParkingWindow; reference: string; bays: string[] }>()
  const confirmation = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (success) confirmation.current?.focus() }, [success])
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!items) return
    const next = items.find(slot => slot.start > now)
    if (!next) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, next.start - Date.now()))
    return () => clearTimeout(timer)
  }, [items, now])

  function booked(updated: ParkingWindow, reference: string, bays: string[]) {
    setItems(list => list?.map(slot => slot.id === updated.id ? updated : slot))
    setSuccess({ slot: updated, reference, bays })
    setSpaces([])
    setSelected('')
  }

  if (!items) return <RequestState error={error} retry={retry} label={t('Loading time slots…')} />
  if (!items.length) return <p role="status">{t('No time slots for this date. Choose another date.')}</p>
  const confirmed = trips.find(trip => trip.id === success?.reference)
  const slot = items.find(item => item.id === selected)
  return (
    <>
      <WindowList trips={trips} slots={items} selected={selected} now={now}
        onSelect={id => { setSpaces([]); setSelected(id); setSuccess(undefined); reveal('choose-space') }} />
      <div aria-live="polite" aria-atomic="true" role={success ? 'status' : undefined}>
        {success && <div className="panel text-forest">
          <h2 ref={confirmation} tabIndex={-1} className="text-xl font-semibold">
            {t('Booking confirmed')} · {t('Reference')} {success.reference}
          </h2>
          <p>{t(kind)} · {success.bays.map(id => t(floorLabel(id)) + ' ' + id).join(', ')}</p>
          <p className="place">{translate(ground.name)} · {formatTime(success.slot.start)} {t('IST')} · {success.slot.remaining} {t('spaces remaining.')}</p>
        </div>}
      </div>
      {confirmed && <DownloadPass booking={confirmed} />}
      {slot && (slot.start <= now && !pending
        ? <p role="alert">{t('This window has started. Choose another start time.')}</p>
        : trips.some(b => b.status === 'confirmed' && Math.abs(b.start - slot.start) < duration)
          ? <p role="alert">{t('This time overlaps another booking. Choose a different time.')}</p>
          : <>
          <SpacePicker key={slot.id} slot={slot} kind={kind} ground={translate(ground.name)}
            selected={spaces} choose={setSpaces} signedIn={signedIn} login={login} />
          {spaces.length && !signedIn ? <div className="flex flex-wrap gap-3">
              <button className="primary" type="button" onClick={login}>{t('Sign in')}</button>
              <button type="button" className="service" onClick={() => setSpaces([])}>{t('Automatic allocation')}</button>
            </div>
            : <BookingForm key={slot.id + signedIn + (spaces.length > 0)} kind={kind} spaces={spaces} slot={slot} ground={translate(ground.temple) + ' · ' + translate(ground.name)} pending={pending}
            setPending={setPending} onSuccess={booked} />}
        </>)}
      {!slot && !items.some(item => item.start > now && item.remaining > 0) &&
        <p>{t('No spaces available. Choose another date or ground.')}</p>}
    </>
  )
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem('language') === 'ml' ? 'ml' : 'en' }
    catch { return 'en' }
  })
  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem('language', language) }
    catch { /* Storage may be blocked. Keep the choice for this session. */ }
  }, [language])

  return (
    <LanguageContext.Provider value={language}>
      <ParkingApp toggle={() => setLanguage(language === 'en' ? 'ml' : 'en')} />
    </LanguageContext.Provider>
  )
}

function ParkingApp({ toggle }: { toggle: () => void }) {
  const { t, malayalam } = useLanguage()
  useEffect(() => {
    document.title = t('Pilgrim Parking') + ' | ' + t('Travancore Devaswom Board')
  }, [t])
  const { items, error, retry } = useList(api.getGrounds)
  const { dates, date, ground, url, select } = useFilters(items)
  const [pending, setPending] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<VehicleKind>('Car')
  const [logout, setLogout] = useState(0)
  const [session, setSession] = useState(currentSession)
  useSyncExternalStore(api.subscribe, api.revision)
  const trips = session ? api.itinerary() : []
  const [showBookings, setShowBookings] = useState(false)
  const [cancellations, setCancellations] = useState(0)

  return (
    <>
      <header className="border-b border-[#dce3dc] bg-white text-forest">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 text-sm sm:px-6 sm:text-lg font-semibold">
          <SquareParking aria-hidden="true" className="size-10 shrink-0 rounded-xl bg-forest p-2 text-white" />
          <span className="flex-1">{t('Travancore Devaswom Board')}</span>
          <button type="button" onClick={toggle} lang={malayalam ? 'en' : 'ml'}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#bbcfc6] px-3 text-sm hover:bg-emerald-50">
            <Languages size={17} aria-hidden="true" />
            {malayalam ? 'English' : 'മലയാളം'}
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
        <div className="parking-banner">
          <h1>{t('Pilgrim Parking')}</h1>
          <p>{t('Plan your parking before your pilgrimage.')}</p>
        </div>
        <SessionPanel dialog={dialog} key={session?.phone} session={session} busy={pending || cancellations > 0}
          onChange={next => { if (!next) setLogout(n => n + 1); setSession(next) }} />
        {session && <TripAlerts trips={trips} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label={t('Parking services')} className="services">
            <button className="service" aria-pressed={!showBookings} disabled={cancellations > 0}
              onClick={() => setShowBookings(false)}>
              <MapPin aria-hidden="true" size={18} />{t('Find parking')}
            </button>
            <button className="service" aria-pressed={showBookings} disabled={pending}
              onClick={() => setShowBookings(true)}>
              <Tickets aria-hidden="true" size={18} />{t('My Bookings')}
            </button>
          </div>
          {!showBookings && url && ground && <CopyLink key={url} url={url} ground={ground.name} date={date} />}
        </div>
        {showBookings ? <MyBookings key={session?.phone} trips={session ? trips : undefined} busy={cancellations > 0}
          changePending={delta => setCancellations(count => count + delta)} />
          : !items ? <RequestState error={error} retry={retry} label={t('Loading parking grounds…')} />
          : !ground ? <p role="status">{t('No parking grounds available.')}</p>
          : <fieldset disabled={pending} className="space-y-6">
              <GroundSelector grounds={items} groundId={ground.id} dates={dates} date={date}
                onGround={id => select(id, date)} onDate={day => select(ground.id, day)} />
              <VehiclePicker kind={kind} select={vehicle => { setKind(vehicle); reveal('parking-times') }} />
              <div id="parking-times" role="region" aria-label={t('Choose a start time (IST)')} tabIndex={-1} className="space-y-5">
                <ParkingDay kind={kind} signedIn={Boolean(session)} login={() => dialog.current?.showModal()}
                trips={trips} key={url + ':' + kind + logout} ground={ground} date={date}
                  pending={pending} setPending={setPending} />
              </div>
            </fieldset>}
      </main>
    </>
  )
}
