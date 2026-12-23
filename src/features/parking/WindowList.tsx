import { duration } from '../../api/planner'
import { useLanguage } from '../../i18n/translations'
import { CheckCircle2, Clock3 } from 'lucide-react'
import type { Booking, ParkingWindow } from '../../api/types'

interface Props {
  trips: Booking[]
  slots: ParkingWindow[]
  selected: string
  onSelect: (id: string) => void
  now: number
}

export function WindowList({ trips, slots, selected, onSelect, now }: Props) {
  const { t, formatTime } = useLanguage()
  return (
    <fieldset>
      <legend className="mb-4 text-xl font-semibold"><Clock3 aria-hidden="true" className="mr-2 inline size-5 text-forest" />{t('Choose a start time (IST)')}</legend>
      <div className="slot-grid">
        {slots.map(slot => {
          const started = slot.start <= now
          const overlap = trips.some(b => b.status === 'confirmed' && Math.abs(b.start - slot.start) < duration)
          const disabled = overlap || started || !slot.remaining
          const checked = selected === slot.id
          return (
            <button key={slot.id} type="button" disabled={disabled} aria-pressed={checked}
              onClick={() => onSelect(slot.id)}
              className="slot">
              <span className="slot-time">
                {formatTime(slot.start)}
                {checked && <CheckCircle2 size={15} aria-hidden="true" />}
              </span>
              <span className="availability">
                {started && <span className="block">{t('Started')}</span>}
                {overlap && !started ? t('Already booked') : slot.remaining ? slot.remaining + ' ' + t('remaining') : t('Full')}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
