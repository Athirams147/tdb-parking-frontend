const timeZone = 'Asia/Kolkata'
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone })
const day = new Intl.DateTimeFormat('en-IN', {
  timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
})
const time = new Intl.DateTimeFormat('en-IN', {
  timeZone, hour: 'numeric', minute: '2-digit', hour12: true,
})

export function parkingDates(now = Date.now()) {
  // IST has no daylight saving transitions.
  return Array.from({ length: 7 }, (_, i) => calendar.format(now + i * 86400000))
}

export const formatDate = (date: string) => day.format(Date.parse(date + 'T00:00:00+05:30'))
export const formatTime = (start: number) => time.format(start)
