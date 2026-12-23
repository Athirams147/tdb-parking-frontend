import { useLanguage } from '../../i18n/translations'
import { Link2, MessageCircle } from 'lucide-react'
import { duration } from '../../api/planner'
import type { Booking } from '../../api/types'
import { parkingLink } from '../../hooks/useFilters'
import { useState } from 'react'

export function BookingShare({ booking }: { booking: Booking }) {
  const { t, translate, formatDate, formatTime } = useLanguage()
  // Window IDs end in -YYYY-MM-DD-HH. Ground IDs can themselves contain hyphens.
  const groundId = booking.windowId.split('-' + booking.date + '-')[0]
  const url = parkingLink(groundId, booking.date)
  const place = [...new Set([booking.temple, booking.groundName])].map(translate).join(' · ')
  const time = formatTime(booking.start) + ' – ' + formatTime(booking.start + duration) + ' ' + t('IST')
  return <ShareActions url={url} title={place + '\n' + formatDate(booking.date) + ' · ' + time} reference={booking.id} />
}

export function CopyLink({ url, ground, date }: { url: string; ground: string; date: string }) {
  const { translate, malayalam } = useLanguage()
  const when = new Date(date + 'T00:00:00+05:30')
  const locale = malayalam ? 'ml-IN' : 'en-IN'
  const weekday = when.toLocaleDateString(locale, { weekday: 'long', timeZone: 'Asia/Kolkata' })
  const day = when.toLocaleDateString(locale, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
  const title = malayalam
    ? `${translate(ground)} പാർക്കിങ് · ${weekday}, ${day}`
    : `${ground} parking for this ${weekday} (${day})`
  return <ShareActions url={url} title={title} />
}

function ShareActions({ url, title, reference }: { url: string; title: string; reference?: string }) {
  const { t, translate } = useLanguage()
  const suffix = reference ? ' ' + reference : ''
  const share = 'https://wa.me/?text=' + encodeURIComponent(title + '\n' + url)
  const [message, setMessage] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch {
      setMessage('Copy the link below.')
    }
  }

  return (
    <div className="share-actions">
      <button type="button" onClick={copy} aria-label={t('Copy link') + suffix}
        className="flex min-h-11 items-center gap-2 rounded-full border border-[#c8d7cf] bg-white px-3 text-sm font-semibold text-forest hover:bg-emerald-50">
        <Link2 size={18} aria-hidden="true" />{t('Copy link')}
      </button>
      <a href={share} target="_blank" rel="noopener noreferrer" aria-label={t('Share on WhatsApp') + suffix}
        className="flex min-h-11 items-center gap-2 rounded-full bg-forest px-3 text-sm font-semibold text-white hover:bg-emerald-950">
        <MessageCircle size={18} aria-hidden="true" />WhatsApp
      </a>
      <span aria-live="polite" className="text-sm empty:hidden">{message && translate(message)}</span>
      {message === 'Copy the link below.' && <input readOnly value={url} aria-label={t('Copy link') + suffix}
        onFocus={event => event.target.select()} />}
    </div>
  )
}
