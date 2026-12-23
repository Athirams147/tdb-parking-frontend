import { useEffect, useState } from 'react'
import { SquareParking } from 'lucide-react'
import { api } from './api/mockApi'
import type { Ground, ParkingWindow } from './api/types'
import { GroundSelector } from './features/parking/GroundSelector'
import { WindowList } from './features/parking/WindowList'
import { BookingForm } from './features/parking/BookingForm'
import { useList, useWindows } from './hooks/useWindows'
import { formatTime } from './utils/dateTime'
import { useFilters } from './hooks/useFilters'
import { CopyLink } from './features/parking/CopyLink'
import { MyBookings } from './features/bookings/MyBookings'

function RequestState({ error, retry, label }: { error: string; retry: () => void; label: string }) {
  return error ? (
    <div role="alert">{error} <button className="primary" onClick={retry}>Retry</button></div>
  ) : <p role="status">Loading {label}…</p>
}

function ParkingDay({ ground, date, pending, setPending }: {
  ground: Ground
  date: string
  pending: boolean
  setPending: (value: boolean) => void
}) {
  const { items, setItems, error, retry } = useWindows(ground.id, date)
  const [selected, setSelected] = useState('')
  const [success, setSuccess] = useState('')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!items) return
    const next = items.find(slot => slot.start > now)
    if (!next) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, next.start - Date.now()))
    return () => clearTimeout(timer)
  }, [items, now])

  function booked(updated: ParkingWindow, reference: string) {
    setItems(list => list?.map(slot => slot.id === updated.id ? updated : slot))
    setSuccess('Booking confirmed for ' + ground.name + ' at ' + formatTime(updated.start)
      + ' IST. Reference ' + reference + '. ' + updated.remaining + ' spaces remaining.')
    setSelected('')
  }

  if (!items) return <RequestState error={error} retry={retry} label="time slots" />
  if (!items.length) return <p role="status">No time slots for this date. Choose another date.</p>
  const slot = items.find(item => item.id === selected)
  return (
    <>
      <WindowList slots={items} selected={selected} now={now}
        onSelect={id => { setSelected(id); setSuccess('') }} />
      {success && <p role="status" className="panel font-semibold text-forest">{success}</p>}
      {slot && (slot.start <= now && !pending
        ? <p role="alert">This window has started. Choose another start time.</p>
        : <BookingForm key={slot.id} slot={slot} ground={ground.name} pending={pending}
            setPending={setPending} onSuccess={booked} />)}
      {!slot && !items.some(item => item.start > now && item.remaining > 0) &&
        <p>No spaces available. Choose another date or ground.</p>}
    </>
  )
}

export default function App() {
  const { items, error, retry } = useList(api.getGrounds)
  const { dates, date, ground, url, select } = useFilters(items)
  const [pending, setPending] = useState(false)
  const [showBookings, setShowBookings] = useState(false)
  const [cancellations, setCancellations] = useState(0)

  return (
    <>
      <header className="border-b-4 border-gold bg-forest text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-5 text-lg font-semibold">
          <SquareParking aria-hidden="true" className="size-8 shrink-0" />
          Travancore Devaswom Board
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-bold text-forest">Pilgrim Parking</h1>
          {!showBookings && url && <CopyLink key={url} url={url} />}
        </div>
        <div role="group" aria-label="Parking services" className="flex flex-wrap gap-2">
          <button className="service" aria-pressed={!showBookings} disabled={cancellations > 0}
            onClick={() => setShowBookings(false)}>Find parking</button>
          <button className="service" aria-pressed={showBookings} disabled={pending}
            onClick={() => setShowBookings(true)}>My Bookings</button>
        </div>
        {showBookings ? <MyBookings busy={cancellations > 0}
          changePending={delta => setCancellations(count => count + delta)} />
          : !items ? <RequestState error={error} retry={retry} label="parking grounds" />
          : !ground ? <p role="status">No parking grounds available.</p>
          : <fieldset disabled={pending} className="space-y-6">
              <GroundSelector grounds={items} groundId={ground.id} dates={dates} date={date}
                onGround={id => select(id, date)} onDate={day => select(ground.id, day)} />
              <ParkingDay key={url} ground={ground} date={date}
                pending={pending} setPending={setPending} />
            </fieldset>}
      </main>
    </>
  )
}
