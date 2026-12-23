import { reveal } from '../../utils/reveal'
import { Landmark, CalendarDays, MapPin, ChevronDown } from 'lucide-react'
import { useLanguage } from '../../i18n/translations'
import type { Ground } from '../../api/types'

interface Props {
  grounds: Ground[]
  dates: string[]
  groundId: string
  date: string
  onGround: (id: string) => void
  onDate: (date: string) => void
}

export function GroundSelector({ grounds, dates, groundId, date, onGround, onDate }: Props) {
  const { t, translate, formatDate } = useLanguage()
  const temple = grounds.find(g => g.id === groundId)?.temple
  const temples = [...new Set(grounds.map(g => g.temple))]
  return (
    <div className="panel filters grid gap-4 md:grid-cols-3">
      <details className="md:col-span-3" onToggle={event => {
        if (event.currentTarget.open) reveal('temple-guide')
      }}>
        <summary id="temple-guide" className="min-h-11 cursor-pointer py-2 font-semibold text-forest">{t('Temple parking guide')}</summary>
        <table className="w-full table-fixed text-left text-sm">
          <caption className="pb-3 text-left">{t('Demo locations · 3 hours per booking')}</caption>
          <thead><tr><th>{t('Temple')}</th><th>{t('Parking ground')}</th></tr></thead>
          <tbody>{temples.map(name => (
            <tr key={name} className="border-t border-stone-200">
              <th scope="row">{translate(name)}</th>
              <td>{grounds.filter(g => g.temple === name).map(g => (
                <button key={g.id} type="button" className="mr-3 min-h-11 text-forest underline"
                  aria-pressed={groundId === g.id}
                  onClick={event => {
                    const guide = event.currentTarget.closest('details')
                    if (guide) guide.open = false
                    onGround(g.id)
                    reveal('parking-date')
                  }}>{translate(g.name)}</button>
              ))}</td>
            </tr>
          ))}</tbody>
        </table>
      </details>
      <label>{t('Temple')}
        <span className="picker">
          <Landmark aria-hidden="true" />
          <select value={temple} onChange={event => {
            const first = grounds.find(g => g.temple === event.target.value)
            if (first) onGround(first.id)
          }}>
            {temples.map(name => <option key={name} value={name}>{translate(name)}</option>)}
          </select>
          <ChevronDown aria-hidden="true" />
        </span>
      </label>
      <label>{t('Parking ground')}
        <span className="picker">
          <MapPin aria-hidden="true" />
          <select value={groundId} onChange={event => onGround(event.target.value)}>
          {grounds.filter(g => g.temple === temple).map(g => <option key={g.id} value={g.id}>{translate(g.name)}</option>)}
        </select>
          <ChevronDown aria-hidden="true" />
        </span>
      </label>
      <label>{t('Parking date')}
        <span className="picker">
          <CalendarDays aria-hidden="true" />
          <select id="parking-date" value={date} onChange={event => onDate(event.target.value)}>
          {dates.map(d => <option key={d} value={d}>{formatDate(d)}</option>)}
        </select>
          <ChevronDown aria-hidden="true" />
        </span>
      </label>

    </div>
  )
}
