import { hasLocale, registerLocale, type Locale } from './i18n'
import { isLocale } from './locales'

/**
 * One chunk per language, fetched only when that language is read.
 *
 * English has no loader: its records are in the entry bundle, because they are
 * the source and the fallback. A visitor on `/es/` downloads the entry bundle
 * and the Spanish chunk; nothing else.
 */
const LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  tr: () => import('./bundles/tr'),
  es: () => import('./bundles/es'),
  de: () => import('./bundles/de'),
  fr: () => import('./bundles/fr'),
  pt: () => import('./bundles/pt'),
}

const pending = new Map<Locale, Promise<void>>()

/**
 * Loads a language once. A second call while the first is in flight waits for
 * the same promise, so a fast double switch cannot register the same chunk
 * twice or leave two copies in the store.
 */
export function loadLocale(locale: Locale): Promise<void> {
  if (hasLocale(locale)) return Promise.resolve()
  const loader = LOADERS[locale]
  if (!loader || !isLocale(locale)) return Promise.resolve()
  const inflight = pending.get(locale)
  if (inflight) return inflight

  const work = loader()
    .then((module) => {
      const bundle = module.default as {
        dict: unknown
        projects: unknown
        categories: unknown
      }
      registerLocale(locale, bundle)
      pending.delete(locale)
    })
    .catch((error: unknown) => {
      // A missing chunk leaves that address in English rather than blank; the
      // page is still usable and the next navigation tries again.
      pending.delete(locale)
      console.warn(`The ${locale} language could not be loaded.`, error)
    })

  pending.set(locale, work)
  return work
}
