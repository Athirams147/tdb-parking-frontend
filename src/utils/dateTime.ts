const timeZone = 'Asia/Kolkata'
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone })
function formats(locale: string) {
  const day = new Intl.DateTimeFormat(locale, {
    timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
  const time = new Intl.DateTimeFormat(locale, {
    timeZone, hour: 'numeric', minute: '2-digit', hour12: true,
  })
  return {
    formatDate: (date: string) => day.format(Date.parse(date + 'T00:00:00+05:30')),
    formatTime: (start: number) => time.format(start),
  }
}

export const dateFormats = { en: formats('en-IN'), ml: formats('ml-IN') }

export function parkingDates(now = Date.now()) {
  // IST has no daylight saving transitions.
  return Array.from({ length: 7 }, (_, i) => calendar.format(now + i * 86400000))
}
