import { useLanguage } from '../../i18n/translations'
import { Link2, MessageCircle } from 'lucide-react'
import { useState } from 'react'

export function CopyLink({ url, ground, date }: { url: string; ground: string; date: string }) {
  const { t, translate, malayalam } = useLanguage()
  const when = new Date(date + 'T00:00:00+05:30')
  const locale = malayalam ? 'ml-IN' : 'en-IN'
  const weekday = when.toLocaleDateString(locale, { weekday: 'long', timeZone: 'Asia/Kolkata' })
  const day = when.toLocaleDateString(locale, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
  const title = malayalam
    ? `${translate(ground)} പാർക്കിങ് · ${weekday}, ${day}`
    : `${ground} parking for this ${weekday} (${day})`
  const share = 'https://wa.me/?text=' + encodeURIComponent(title + '\n' + url)
  const [message, setMessage] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch {
      setMessage('Copy the link from your address bar.')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copy}
        className="flex min-h-11 items-center gap-2 rounded-full border border-[#c8d7cf] bg-white px-3 text-sm font-semibold text-forest hover:bg-emerald-50">
        <Link2 size={18} aria-hidden="true" />{t('Copy link')}
      </button>
      <a href={share} target="_blank" rel="noopener noreferrer" aria-label={t('Share on WhatsApp')}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-3 text-sm font-semibold text-white hover:bg-emerald-950">
        <MessageCircle size={18} aria-hidden="true" />WhatsApp
      </a>
      <span aria-live="polite" className="text-sm empty:hidden">{message && translate(message)}</span>
    </div>
  )
}
