import { useLanguage } from '../../i18n/translations'
import { CheckCircle2 } from 'lucide-react'
import type { ParkingWindow } from '../../api/types'

interface Props {
  slots: ParkingWindow[]
  selected: string
  onSelect: (id: string) => void
  now: number
}

export function WindowList({ slots, selected, onSelect, now }: Props) {
  const { t, formatTime } = useLanguage()
  return (
    <fieldset>
      <legend className="mb-3 text-xl font-semibold">{t('Choose a start time (IST)')}</legend>
      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {slots.map(slot => {
          const started = slot.start <= now
          const disabled = started || !slot.remaining
          const checked = selected === slot.id
          return (
            <button key={slot.id} type="button" disabled={disabled} aria-pressed={checked}
              onClick={() => onSelect(slot.id)}
              className="rounded-xl border border-[#657d72] bg-white p-3 text-left enabled:hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white disabled:bg-stone-100 disabled:text-stone-600 sm:p-4">
              <span className="flex flex-wrap items-center justify-between text-lg font-semibold">
                {formatTime(slot.start)}
                {checked && <CheckCircle2 size={18} aria-hidden="true" />}
              </span>
              <span className="text-sm">
                {started && t('Started') + ' · '}
                {slot.remaining ? slot.remaining + ' ' + t('remaining') : t('Full')}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
