import registry from './locales.json'

/**
 * One list of languages, read by the app, the static page builder and the
 * checks. Adding a language means adding a line here and its five data files;
 * nothing in the code counts to two any more.
 *
 * `legal` says whether the privacy notice, the disclaimer, the accessibility
 * statement and the clinic one-pager exist in that language. The four newer
 * languages link to the English documents instead of publishing a translation
 * nobody reviewed.
 */
export type LocaleInfo = {
  code: string
  /** The name in its own language, which is what a visitor looks for. */
  label: string
  english: string
  htmlLang: string
  ogLocale: string
  dateLocale: string
  legal: boolean
}

export const LOCALE_REGISTRY = registry as LocaleInfo[]

export const LOCALES = LOCALE_REGISTRY.map((info) => info.code)

export type Locale = string

export const localeInfo = (locale: string): LocaleInfo =>
  LOCALE_REGISTRY.find((info) => info.code === locale) ?? LOCALE_REGISTRY[0]

export const isLocale = (value: string | null | undefined): value is string =>
  Boolean(value) && LOCALES.includes(value as string)

/** The address a language lives under: nothing for English, `es/` for Spanish. */
export const localePrefix = (locale: string) => (locale === 'en' ? '' : `${locale}/`)

/** The languages whose legal pages are published, English first. */
export const LEGAL_LOCALES = LOCALE_REGISTRY.filter((info) => info.legal).map((info) => info.code)

/** Where a legal page lives for a language that has none: the English one. */
export const legalPrefix = (locale: string) => (localeInfo(locale).legal ? localePrefix(locale) : '')
