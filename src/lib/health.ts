import type { Live } from './live'
import type { Versions } from './versions'
import { localeInfo } from '../i18n/locales'

const date = (value: string, locale: string) => {
  const parsed = new Date(`${value}T12:00:00Z`)
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toLocaleDateString(localeInfo(locale).dateLocale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

export type HealthText = (key: string, vars?: Record<string, string | number>) => string

/**
 * One short line for the modal: the published version and the last live check.
 * Missing data is said plainly instead of hidden, so the line never implies a
 * check that did not happen.
 */
export function healthLine(
  id: string,
  versions: Versions,
  live: Live | null,
  locale: string,
  t: HealthText,
): string {
  const version = versions[id]?.version
  const parts = [version ? `v${version}` : t('health.versionMissing')]
  const checked = live?.checked ? date(live.checked, locale) : null
  const entry = live?.tools?.[id]

  if (checked && entry) {
    parts.push(
      entry.reachable ? t('health.reachable', { date: checked }) : t('health.noAnswer', { date: checked }),
    )
  }

  return parts.join(' · ')
}
