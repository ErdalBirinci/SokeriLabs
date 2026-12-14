/**
 * The words on the generated pages — the per-tool page, the index, the limits
 * table and the changelog. The hub's copy lives in `src/i18n/`, but these pages
 * are written by Node after Vite finishes, so their copy lives here where both
 * the builder and the checks can read it.
 *
 * One file per language under `scripts/copy/`, so a translator owns a file and
 * nothing else. The language list itself is `src/i18n/locales.json`, the same
 * file the app reads: adding a language is one line there plus its copy.
 *
 * A translated page is a full page, never a fragment: same headings, same links,
 * same device status.
 */
import { readFileSync } from 'node:fs'
import en from './copy/en.mjs'
import tr from './copy/tr.mjs'
import es from './copy/es.mjs'
import de from './copy/de.mjs'
import fr from './copy/fr.mjs'
import pt from './copy/pt.mjs'

const REGISTRY = JSON.parse(
  readFileSync(new URL('../src/i18n/locales.json', import.meta.url), 'utf8'),
)

const COPY = { en, tr, es, de, fr, pt }

export const PAGE_LOCALES = REGISTRY.map((info) => info.code)

/** The languages that publish their own legal documents. */
export const LEGAL_LOCALES = REGISTRY.filter((info) => info.legal).map((info) => info.code)

export function localeInfo(code) {
  const info = REGISTRY.find((entry) => entry.code === code)
  if (!info) throw new Error(`No language named "${code}" in src/i18n/locales.json`)
  return info
}

export function pageCopy(locale) {
  const copy = COPY[locale]
  if (!copy) throw new Error(`No page copy for "${locale}"`)
  const info = localeInfo(locale)
  return { ...info, languageName: info.label, ...copy }
}

/** The prefix a language lives under: nothing for English, `es/` for Spanish. */
export const localePrefix = (locale) => (locale === 'en' ? '' : `${locale}/`)

/** Where a legal page lives: the language's own, or the English one it borrows. */
export const legalPrefix = (locale) => (localeInfo(locale).legal ? localePrefix(locale) : '')

/** `{name}` style placeholders, filled in one place so a page cannot miss one. */
export function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match,
  )
}

export function formatDate(locale, iso) {
  if (!iso) return null
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(pageCopy(locale).dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
