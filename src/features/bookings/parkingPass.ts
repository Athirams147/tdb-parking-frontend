import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import qrcode from 'qrcode-generator'
import { parkingDates } from '../../utils/dateTime'
import { duration } from '../../api/planner'
import { floorLabel } from '../../api/spaces'
import type { Booking } from '../../api/types'
import type { useLanguage } from '../../i18n/translations'

const forest = '#10463b'
const gold = '#f0d597'
const muted = '#456057'
const white = '#ffffff'

function ist(ms: number) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(ms)
}

// Intentionally offline. Never encode the whole booking or browser session.
export function passText(b: Booking) {
  return [
    'Sample parking pass | ' + b.id,
    b.temple + ' / ' + b.groundName,
    b.date + ' | ' + ist(b.start) + ' - ' + ist(b.start + duration) + ' IST' +
      (parkingDates(b.start + duration)[0] !== b.date ? ' (+1 day)' : ''),
    (b.kind ?? 'Car') + ' | ' + (b.spaces?.join(', ') || 'Automatic allocation'),
    'G = ground floor / 1 = first floor',
    'Not valid for gate entry',
  ].join('\n')
}

function color(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

export async function createParkingPass(b: Booking, language: ReturnType<typeof useLanguage>) {
  const { t, translate, formatDate, formatTime } = language
  const doc = await PDFDocument.create()
  doc.setTitle(t('Parking pass') + ' · ' + b.id)
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const qr = qrcode(0, 'M')
  qr.addData(passText(b))
  qr.make()
  const count = qr.getModuleCount()
  const perPage = 8
  const pages = Math.ceil(b.vehicles.length / perPage)
  for (let index = 0; index < pages; index++) {
    const rows = Math.min(perPage, b.vehicles.length - index * perPage)
    const trim = (perPage - rows) * 26
    const page = doc.addPage([420, 595 - trim])
    page.translateContent(0, -trim)
    const box = (x: number, y: number, width: number, height: number, fill: string) =>
      page.drawRectangle({ x, y, width, height, color: color(fill) })

    async function label(value: string, x: number, y: number, size: number,
      maxWidth: number, fill = forest, strong = false) {
      const font = strong ? bold : normal
      if (!/[\u0d00-\u0d7f]/.test(value)) {
        const fitted = Math.min(size, size * maxWidth / font.widthOfTextAtSize(value, size))
        page.drawText(value, { x, y, font, size: fitted, color: color(fill) })
        return
      }
      // Browser shaping preserves joined Malayalam letters absent from PDF base fonts.
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      const style = (strong ? '600 ' : '') + size * 4 + 'px system-ui'
      ctx.font = style
      canvas.width = Math.ceil(ctx.measureText(value).width) + 8
      canvas.height = size * 8
      ctx.font = style
      ctx.fillStyle = fill
      ctx.fillText(value, 4, size * 5.5)
      const image = await doc.embedPng(canvas.toDataURL('image/png'))
      const scale = Math.min(0.25, maxWidth / canvas.width)
      page.drawImage(image, { x, y: y - size * 2.5 * scale, width: canvas.width * scale, height: canvas.height * scale })
    }

    box(0, 0, 420, 595, '#f8f7f2')
    box(0, 505, 420, 90, forest)
    box(0, 502, 420, 3, gold)
    await label(t('Travancore Devaswom Board'), 24, 566, 11, 365, gold, true)
    await label(t('Parking pass'), 24, 528, 24, 248, white, true)
    await label(b.id, 285, 531, 17, 110, white, true)

    box(17, 308, 386, 178, white)
    await label(t('Temple'), 29, 460, 10, 184, muted)
    await label(translate(b.temple), 29, 439, 16, 184, forest, true)
    await label(t('Parking ground'), 29, 413, 10, 184, muted)
    await label(translate(b.groundName), 29, 392, 16, 184, forest, true)
    await label(formatDate(b.date), 29, 358, 12, 184, forest, true)
    const end = b.start + duration
    const nextDay = parkingDates(end)[0] !== b.date ? ' (+1)' : ''
    await label(formatTime(b.start) + ' – ' + formatTime(end) + ' IST' + nextDay, 29, 335, 12, 184)
    // Keep four clear modules around each side of the code.
    const unit = 164 / (count + 8)
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) box(225 + (col + 4) * unit, 315 + (count + 3 - row) * unit,
          unit + 0.04, unit + 0.04, '#000000')
      }
    }

    box(17, 265, 386, 32, forest)
    await label(t(b.kind ?? 'Car') + ' · ' + t('Vehicle registration'), 29, 277, 11, 174, white, true)
    await label(t('Floor and space'), 212, 277, 11, 175, white, true)
    for (let i = 0; i < perPage; i++) {
      const position = index * perPage + i
      if (!b.vehicles[position]) break
      const bay = b.spaces?.[position]
      box(17, 239 - i * 26, 386, 26, i % 2 ? '#eaf1ec' : white)
      await label(b.vehicles[position], 29, 248 - i * 26, 12, 172, forest, true)
      await label(bay ? t(floorLabel(bay)) + ' · ' + bay : t('Automatic allocation'),
        212, 248 - i * 26, 11, 174)
    }
    await label(t('Sample pass. Not valid for gate entry.'), 20, 27 + trim, 10, 330, muted, true)
    await label((index + 1) + ' / ' + pages, 361, 27 + trim, 10, 43)
  }
  return doc.save()
}
