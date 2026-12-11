import { useEffect, useState } from 'react'

export type LiveTool = {
  reachable: boolean
  status: number
}

export type Live = {
  checked: string
  tools: Record<string, LiveTool>
}

// The weekly check writes one small snapshot. A missing file means the check has
// not run yet, not that every tool is down, so it resolves to null.
let cache: Promise<Live | null> | null = null

function load() {
  cache ??= fetch(`${import.meta.env.BASE_URL}live.json`, { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) =>
      data && typeof data.checked === 'string' && data.tools ? (data as Live) : null,
    )
    .catch(() => null)
  return cache
}

export function useLive() {
  const [live, setLive] = useState<Live | null>(null)

  useEffect(() => {
    let alive = true
    load().then((value) => {
      if (alive) setLive(value)
    })
    return () => {
      alive = false
    }
  }, [])

  return live
}
