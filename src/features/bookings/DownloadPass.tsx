import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../../api/mockApi'
import { duration } from '../../api/planner'
import type { Booking } from '../../api/types'
import { useLanguage } from '../../i18n/translations'

export function DownloadPass({ booking }: { booking: Booking }) {
  const language = useLanguage()
  const { t } = language
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const end = booking.start + duration
  const [expired, setExpired] = useState(() => Date.now() >= end)

  useEffect(() => {
    if (expired) return
    const timer = setTimeout(() => setExpired(true), Math.max(0, end - Date.now()))
    return () => clearTimeout(timer)
  }, [end, expired])

  if (expired || booking.status !== 'confirmed') return null

  async function download() {
    setFailed(false)
    setBusy(true)
    try {
      const { createParkingPass } = await import('./parkingPass')
      const bytes = await createParkingPass(booking, language)
      const current = api.itinerary().find(item => item.id === booking.id && item.phone === booking.phone)
      if (current?.status !== 'confirmed' || Date.now() >= end) throw new Error('Pass unavailable')
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'Parking-' + booking.id + '.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button type="button" disabled={busy} onClick={download}
        aria-label={t('Download pass (PDF)') + ' ' + booking.id}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-forest px-3 text-sm font-semibold text-white">
        <Download size={16} aria-hidden="true" />
        {busy ? t('Preparing pass…') : t('Download pass (PDF)')}
      </button>
      {failed && <p role="alert">{t('Pass unavailable. Check your booking and try again.')}</p>}
    </div>
  )
}
