import type { VehicleKind } from '../api/types'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/mockApi'

// A missing result represents loading. An empty array is a successful response.
export function useList<T>(load: () => Promise<T[]>) {
  const [items, setItems] = useState<T[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    // Skip effects already cleaned up by Strict Mode before starting the request.
    queueMicrotask(async () => {
      if (!active) return
      try {
        const data = await load()
        if (active) setItems(data)
      } catch {
        if (active) setError('Unable to load parking information.')
      }
    })
    return () => { active = false }
  }, [load, attempt])

  function retry() {
    setError('')
    setAttempt(n => n + 1)
  }

  return { items, setItems, error, retry }
}

export function useWindows(groundId: string, date: string, kind: VehicleKind) {
  const load = useCallback(() => kind === 'Car' ? api.getWindows(groundId, date)
    : api.getWindows(groundId, date, kind), [groundId, date, kind])
  return useList(load)
}
