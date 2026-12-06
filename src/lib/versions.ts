import { useEffect, useState } from 'react'

export type VersionEntry = {
  version: string | null
  source: string | null
  updated: string | null
}

export type Versions = Record<string, VersionEntry>

// One request for the whole grid, shared by every card and the "recently
// updated" strip. The snapshot is written by `npm run versions`, so a tool that
// publishes nothing simply has no version rather than a failed request.
let cache: Promise<Versions> | null = null

function load() {
  cache ??= fetch(`${import.meta.env.BASE_URL}versions.json`, { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => (data?.tools ?? {}) as Versions)
    .catch(() => ({}))
  return cache
}

export function useVersions() {
  const [versions, setVersions] = useState<Versions>({})

  useEffect(() => {
    let alive = true
    load().then((value) => {
      if (alive) setVersions(value)
    })
    return () => {
      alive = false
    }
  }, [])

  return versions
}
