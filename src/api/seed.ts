import { parkingDates } from '../utils/dateTime'
import type { Ground, ParkingWindow } from './types'

export function seed(now: number) {
  const grounds: Ground[] = [
    { id: 'nilakkal', name: 'Nilakkal' },
    { id: 'pamba', name: 'Pamba' },
    { id: 'erumely', name: 'Erumely' },
  ]
  const windows: ParkingWindow[] = []
  for (const [index, ground] of grounds.entries()) {
    for (const date of parkingDates(now)) {
      for (const [i, hour] of ['00', '06', '09', '12', '15', '18', '21'].entries()) {
        windows.push({
          id: [ground.id, date, hour].join('-'),
          groundId: ground.id,
          date,
          start: Date.parse(date + 'T' + hour + ':00:00+05:30'),
          capacity: 20,
          remaining: [4, 10, 0, 8 + index, 3, 10, 6 + index][i],
        })
      }
    }
  }
  return { grounds, windows }
}
