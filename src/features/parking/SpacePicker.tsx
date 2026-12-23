import { ArrowRight, Check, Layers, MapPin } from 'lucide-react'
import { useState } from 'react'
import { bayRows, floors, kinds } from '../../api/spaces'
import type { ParkingWindow, VehicleKind } from '../../api/types'
import { useLanguage } from '../../i18n/translations'
import { VehicleArt } from './VehicleArt'

export function VehiclePicker({ kind, select }: { kind: VehicleKind; select: (value: VehicleKind) => void }) {
  const { t } = useLanguage()
  return (
    <fieldset>
      <legend className="mb-3 text-xl font-semibold">{t('Choose a vehicle')}</legend>
      <div className="vehicle-types">
        {kinds.map(item => (
          <button type="button" key={item} aria-pressed={kind === item} onClick={() => select(item)}>
            <VehicleArt kind={item} />
            <span><strong>{t(item)}</strong>
              <small>{t(item === 'Bike' ? 'Two-wheeler' : item === 'Car' ? 'Four-wheeler' : 'Large vehicle')}</small>
            </span>
            {kind === item && <Check size={18} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

interface Props {
  kind: VehicleKind
  ground: string
  slot: ParkingWindow
  selected: string[]
  choose: (values: string[]) => void
  signedIn: boolean
  login: () => void
}

export function SpacePicker({ kind, ground, slot, selected, choose, signedIn, login }: Props) {
  const { t, formatTime } = useLanguage()
  const [level, setLevel] = useState(0)
  const rows = bayRows(kind)
  const free = slot.free ?? []
  const bays = rows[level]
  const half = bays.length / 2

  function bay(id: string) {
    const occupied = !free.includes(id)
    const chosen = selected.includes(id)
    return (
      <button key={id} type="button" className="bay" disabled={occupied} aria-pressed={chosen}
        aria-label={id + ' · ' + t(occupied ? 'Occupied' : chosen ? 'Selected' : 'Available')}
        onClick={() => {
          choose(chosen ? selected.filter(value => value !== id)
            : signedIn ? [...selected, id] : [id])
          if (!signedIn && !chosen) login()
        }}>
        {occupied ? <VehicleArt kind={kind} overhead /> : chosen ? <Check aria-hidden="true" /> : null}
        <span>{id}</span>
      </button>
    )
  }

  return (
    <section className="panel space-y-4" aria-labelledby="choose-space">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 tabIndex={-1} id="choose-space" className="text-xl font-semibold">{t('Choose a parking space')}</h2>
          <p className="place mt-1 text-sm"><MapPin aria-hidden="true" className="mr-1 inline" size={16} />
            {ground} · {formatTime(slot.start)} {t('IST')} · {t(kind)}
          </p>
        </div>
        <div className="floor-list">
          {rows.map((row, i) => (
            <button type="button" key={i} aria-pressed={level === i}
              onClick={() => { if (level !== i) { setLevel(i); choose([]) } }}>
              <Layers aria-hidden="true" size={16} />{t(floors[i])}
              <span>{row.filter(id => free.includes(id)).length} {t('remaining')}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="lot">
        <div>{bays.slice(0, half).map(bay)}</div>
        <p><ArrowRight size={18} aria-hidden="true" />{t(floors[level])}<ArrowRight size={18} aria-hidden="true" /></p>
        <div>{bays.slice(half).map(bay)}</div>
      </div>
      <div className="bay-key">
        <span>{t('Available')}</span><span>{t('Selected')}</span><span>{t('Occupied')}</span>
      </div>
      <p className="text-sm text-stone-700">{signedIn ? t('Select one space per vehicle on this floor.')
        : t('Choose a space to sign in, or use automatic allocation below.')}</p>
    </section>
  )
}
