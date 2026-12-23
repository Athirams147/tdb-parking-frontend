import { useEffect, useState } from 'react'
import type { Ground } from '../api/types'
import { parkingDates } from '../utils/dateTime'

// Build from the path alone so unrelated parameters and fragments are never shared.
export function parkingLink(id: string, day: string) {
  const url = new URL(location.pathname, location.origin)
  url.search = new URLSearchParams({ ground: id, date: day }).toString()
  return url.href
}

export function useFilters(grounds: Ground[] | undefined) {
  const [dates] = useState(() => parkingDates())
  const [search, setSearch] = useState(() => location.search)
  const params = new URLSearchParams(search)
  const ground = grounds?.find(item => item.id === params.get('ground')) ?? grounds?.[0]
  const date = dates.find(day => day === params.get('date')) ?? dates[0]

  useEffect(() => {
    const restore = () => setSearch(location.search)
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  const url = ground && parkingLink(ground.id, date)
  useEffect(() => {
    if (url && location.href !== url) history.replaceState(history.state, '', url)
  }, [url, search])

  function select(id: string, day: string) {
    const next = parkingLink(id, day)
    if (next === url) return
    history.pushState(null, '', next)
    // pushState doesn't dispatch popstate.
    setSearch(location.search)
  }

  return { dates, date, ground, url, select }
}
