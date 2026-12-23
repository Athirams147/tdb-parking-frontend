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
  return (
    <div className="panel grid gap-4 sm:grid-cols-2">
      <label>{t('Parking ground')}
        <select value={groundId} onChange={event => onGround(event.target.value)}>
          {grounds.map(g => <option key={g.id} value={g.id}>{translate(g.name)}</option>)}
        </select>
      </label>
      <label>{t('Parking date')}
        <select value={date} onChange={event => onDate(event.target.value)}>
          {dates.map(d => <option key={d} value={d}>{formatDate(d)}</option>)}
        </select>
      </label>
    </div>
  )
}
