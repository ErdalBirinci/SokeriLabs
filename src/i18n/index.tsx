import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  categoryLabelsFor,
  dict,
  htmlLang,
  localizedCategories,
  localizedPaths,
  localizedProject,
  localizedProjects,
  localizedQuestions,
  translate,
  translateList,
  type Dict,
  type FinderQuestion,
  type Locale,
  type LocalPath,
  type Vars,
} from './i18n'
import { LOCALES, isLocale, localeInfo, localePrefix } from './locales'
import { loadLocale } from './load'
import type { Category, CategoryId } from '../data/categories'
import type { Project } from '../data/projects'

const STORAGE_KEY = 'sokeri-lang'
const BASE = import.meta.env.BASE_URL

/** `/es/` is the Spanish hub, so the path alone can choose the language. */
function pathLocale(): Locale | null {
  const path = window.location.pathname
  const relative = path.startsWith(BASE) ? path.slice(BASE.length) : path.replace(/^\//, '')
  const first = relative.split('/')[0]
  return first && first !== 'en' && isLocale(first) ? first : null
}

/** The language a browser asks for, when the address does not say. */
function browserLocale(): Locale {
  const asked = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const language of asked) {
    const base = language?.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return 'en'
}

/**
 * A shared `/es/` address outranks a stored choice, and both outrank the
 * browser's language. `?lang=es` still works, so an older link keeps working.
 */
export function initialLocale(): Locale {
  const fromPath = pathLocale()
  if (fromPath) return fromPath
  try {
    const param = new URLSearchParams(window.location.search).get('lang')
    if (isLocale(param)) return param
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (isLocale(stored)) return stored
  } catch {
    /* storage and the address can both be blocked; the browser language is enough */
  }
  return browserLocale()
}

/**
 * The language is part of the address. In the built site that is the path, so a
 * shared link and a reload both keep it; in development the server has no
 * `/es/` page, so the query string carries it instead.
 */
function syncAddress(locale: Locale) {
  const url = new URL(window.location.href)
  if (import.meta.env.PROD) {
    window.history.replaceState(
      null,
      '',
      `${BASE}${localePrefix(locale)}${url.search}${url.hash}`,
    )
    return
  }
  if (locale === 'en') url.searchParams.delete('lang')
  else url.searchParams.set('lang', locale)
  const search = url.searchParams.toString()
  window.history.replaceState(null, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`)
}

type Context = {
  locale: Locale
  setLocale: (locale: Locale) => void
  /** True while the chosen language is on its way; the page keeps the old one. */
  busy: boolean
  t: (key: string, vars?: Vars) => string
  list: (key: string) => string[]
}

const LocaleContext = createContext<Context | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [busy, setBusy] = useState(false)
  // A slow chunk must not overwrite a language the visitor picked after it.
  const wanted = useRef<Locale | null>(null)

  useEffect(() => {
    const source = translate(locale, 'meta.title', { count: localizedProjects(locale).length })
    const description = translate(locale, 'meta.description', {
      count: localizedProjects(locale).length,
    })

    document.documentElement.lang = htmlLang(locale)
    document.title = source
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', description)
    const ogTitle = document.querySelector('meta[property="og:title"]')
    if (ogTitle) ogTitle.setAttribute('content', source)
    const ogDescription = document.querySelector('meta[property="og:description"]')
    if (ogDescription) ogDescription.setAttribute('content', description)
    const ogLocale = document.querySelector('meta[property="og:locale"]')
    if (ogLocale) ogLocale.setAttribute('content', localeInfo(locale).ogLocale)

    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      /* storage can be blocked; the choice still holds for this page */
    }
    syncAddress(locale)
  }, [locale])

  /**
   * Choosing a language fetches its chunk first and swaps the page when it is
   * here. Until then the visitor keeps reading the language on screen, so a
   * switch never empties the page or shows half of two languages.
   */
  const setLocale = useCallback((next: Locale) => {
    if (!LOCALES.includes(next)) return
    wanted.current = next
    if (next === locale) return
    setBusy(true)
    void loadLocale(next).then(() => {
      if (wanted.current === next) setLocaleState(next)
      setBusy(false)
    })
  }, [locale])

  const value = useMemo<Context>(
    () => ({
      locale,
      setLocale,
      busy,
      t: (key, vars) => translate(locale, key, vars),
      list: (key) => translateList(locale, key),
    }),
    [locale, setLocale, busy],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useI18n(): Context {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('useI18n must be used inside LocaleProvider')
  return context
}

export const useT = () => useI18n().t

/** The dictionary itself, for arrays of objects such as the principles. */
export function useDict(): Dict {
  const { locale } = useI18n()
  return dict(locale)
}

export function useProjects(): Project[] {
  const { locale } = useI18n()
  return useMemo(() => localizedProjects(locale), [locale])
}

export function useProject(id: string | null | undefined) {
  const { locale } = useI18n()
  return useMemo(() => localizedProject(locale, id) ?? null, [locale, id])
}

export function useCategories(): Category[] {
  const { locale } = useI18n()
  return useMemo(() => localizedCategories(locale), [locale])
}

export function useCategoryLabels() {
  const { locale } = useI18n()
  return useCallback((ids: readonly CategoryId[]) => categoryLabelsFor(locale, ids), [locale])
}

export function usePaths(): LocalPath[] {
  const { locale } = useI18n()
  return useMemo(() => localizedPaths(locale), [locale])
}

export function useQuestions(): FinderQuestion[] {
  const { locale } = useI18n()
  return useMemo(() => localizedQuestions(locale), [locale])
}

export type { Dict, Locale, LocalPath, FinderQuestion }
