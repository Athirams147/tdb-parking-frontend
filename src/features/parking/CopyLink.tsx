import { useLanguage } from '../../i18n/translations'
import { Link2 } from 'lucide-react'
import { useState } from 'react'

export function CopyLink({ url }: { url: string }) {
  const { t, translate } = useLanguage()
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
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy}
        className="flex min-h-11 items-center gap-2 rounded-full border border-[#c8d7cf] bg-white px-4 text-sm font-semibold text-forest hover:bg-emerald-50">
        <Link2 size={18} aria-hidden="true" />{t('Copy link')}
      </button>
      <span aria-live="polite" className="text-sm empty:hidden">{message && translate(message)}</span>
    </div>
  )
}
