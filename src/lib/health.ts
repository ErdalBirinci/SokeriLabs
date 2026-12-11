import type { Live } from './live'
import type { Versions } from './versions'

const date = (value: string) => {
  const parsed = new Date(`${value}T12:00:00Z`)
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * One short line for the modal: the published version and the last live check.
 * Missing data is said plainly instead of hidden, so the line never implies a
 * check that did not happen.
 */
export function healthLine(id: string, versions: Versions, live: Live | null): string {
  const version = versions[id]?.version
  const parts = [version ? `v${version}` : 'Version not published']
  const checked = live?.checked ? date(live.checked) : null
  const entry = live?.tools?.[id]

  if (checked && entry) {
    parts.push(entry.reachable ? `reachable, checked ${checked}` : `no answer on ${checked}`)
  }

  return parts.join(' · ')
}
