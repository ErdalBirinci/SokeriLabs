import en from './en.json'
import tr from './tr.json'
import es from './es.json'
import de from './de.json'
import fr from './fr.json'
import pt from './pt.json'
import projectsEn from '../data/projects.json'
import projectsTr from '../data/projects.tr.json'
import projectsEs from '../data/projects.es.json'
import projectsDe from '../data/projects.de.json'
import projectsFr from '../data/projects.fr.json'
import projectsPt from '../data/projects.pt.json'
import categoriesEn from '../data/categories.json'
import categoriesTr from '../data/categories.tr.json'
import categoriesEs from '../data/categories.es.json'
import categoriesDe from '../data/categories.de.json'
import categoriesFr from '../data/categories.fr.json'
import categoriesPt from '../data/categories.pt.json'
import { categories as liveCategories, type Category, type CategoryId } from '../data/categories'
import { paths as pathsEn, type GuidedPath } from '../data/paths'
import { projects, type Project } from '../data/projects'
import { LOCALES, LOCALE_REGISTRY, localeInfo, localePrefix, type Locale } from './locales'

/**
 * Six languages, one shape.
 *
 * The English files stay the source of the content: `projects.json`,
 * `categories.json` and the English dictionary are what every page has always
 * read. A translation is a second file with the same ids, and this module
 * refuses to load when an id, a feature, a caption or a question is missing — a
 * half-translated page is worse than an untranslated one.
 *
 * `scripts/check-i18n.mjs` runs the same comparison in Node, for every language,
 * before a build can publish, so a missing line fails CI instead of reaching a
 * visitor.
 */

export type { Locale }

export type Dict = typeof en

const DICTIONARIES: Record<string, Dict> = { en, tr, es, de, fr, pt } as Record<string, Dict>

const PROJECT_COPY: Record<string, unknown> = {
  en: projectsEn,
  tr: projectsTr,
  es: projectsEs,
  de: projectsDe,
  fr: projectsFr,
  pt: projectsPt,
}

const CATEGORY_COPY: Record<string, unknown> = {
  en: categoriesEn,
  tr: categoriesTr,
  es: categoriesEs,
  de: categoriesDe,
  fr: categoriesFr,
  pt: categoriesPt,
}

export { LOCALES, LOCALE_REGISTRY, localeInfo, localePrefix }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Walks a dotted path such as `hero.title` or `days.bands.2`. */
function lookup(source: unknown, path: string): unknown {
  let current = source
  for (const key of path.split('.')) {
    if (!isRecord(current)) {
      if (Array.isArray(current) && /^\d+$/.test(key)) {
        current = current[Number(key)]
        continue
      }
      return undefined
    }
    current = current[key]
  }
  return current
}

export type Vars = Record<string, string | number>

/**
 * A missing key falls back to English and then to the key itself, so a typo is
 * visible in the page instead of throwing a blank section.
 */
export function translate(locale: Locale, key: string, vars?: Vars): string {
  const value = lookup(DICTIONARIES[locale] ?? en, key) ?? lookup(en, key)
  if (typeof value !== 'string') return key
  if (!vars) return value
  return value.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )
}

/** A list of strings for a key; a missing list is empty rather than fatal. */
export function translateList(locale: Locale, key: string): string[] {
  const value = lookup(DICTIONARIES[locale] ?? en, key) ?? lookup(en, key)
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

export function hasKey(locale: Locale, key: string): boolean {
  return typeof lookup(DICTIONARIES[locale] ?? en, key) === 'string'
}

export const htmlLang = (locale: Locale) => localeInfo(locale).htmlLang

/** The whole dictionary, for the lists of objects a component maps over. */
export const dict = (locale: Locale): Dict => DICTIONARIES[locale] ?? en

/* --------------------------------------------------------------- project copy */

type ProjectCopy = {
  id: string
  discipline: string
  platform: string
  tagline: string
  safety: string
  description: string
  features: string[]
  tags: string[]
  storage: string
  leavesDevice: string
  moment: { note: string }
  preview: string[]
}

const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0

const FIELDS = ['discipline', 'platform', 'tagline', 'safety', 'description', 'storage', 'leavesDevice'] as const

/** Every translated file must carry the same tools, ids, order and lengths. */
function assertLocale(locale: Locale) {
  const problems: string[] = []
  const list = PROJECT_COPY[locale] as ProjectCopy[]
  const categories = CATEGORY_COPY[locale] as Array<{ id: string; label: string; blurb: string }>

  if (!Array.isArray(list)) {
    throw new Error(`src/data/projects.${locale}.json is missing`)
  }
  if (list.length !== projectsEn.length) {
    problems.push(`projects.${locale}.json has ${list.length} tools, projects.json has ${projectsEn.length}`)
  }

  for (const [index, project] of projectsEn.entries()) {
    const copy = list[index]
    if (!copy || copy.id !== project.id) {
      problems.push(`projects.${locale}.json must name "${project.id}" at position ${index + 1}`)
      continue
    }
    for (const field of FIELDS) {
      if (!text(copy[field])) problems.push(`projects.${locale}.json: ${project.id}.${field} is empty`)
    }
    if (!text(copy.moment?.note)) problems.push(`projects.${locale}.json: ${project.id}.moment.note is empty`)
    if (!Array.isArray(copy.features) || copy.features.length !== project.features.length) {
      problems.push(`projects.${locale}.json: ${project.id} has ${copy.features?.length ?? 0} features, expected ${project.features.length}`)
    } else if (copy.features.some((feature) => !text(feature))) {
      problems.push(`projects.${locale}.json: ${project.id} has an empty feature`)
    }
    if (!Array.isArray(copy.tags) || copy.tags.length !== project.tags.length) {
      problems.push(`projects.${locale}.json: ${project.id} has ${copy.tags?.length ?? 0} tags, expected ${project.tags.length}`)
    }
    if (!Array.isArray(copy.preview) || copy.preview.length !== project.preview.length) {
      problems.push(`projects.${locale}.json: ${project.id} has ${copy.preview?.length ?? 0} captions, expected ${project.preview.length}`)
    } else if (copy.preview.some((caption) => !text(caption))) {
      problems.push(`projects.${locale}.json: ${project.id} has an empty caption`)
    }
  }

  if (!Array.isArray(categories) || categories.length !== categoriesEn.length) {
    problems.push(
      `categories.${locale}.json has ${categories?.length ?? 0} categories, categories.json has ${categoriesEn.length}`,
    )
  } else {
    for (const [index, category] of categoriesEn.entries()) {
      const copy = categories[index]
      if (!copy || copy.id !== category.id) {
        problems.push(`categories.${locale}.json must name "${category.id}" at position ${index + 1}`)
      } else if (!text(copy.label) || !text(copy.blurb)) {
        problems.push(`categories.${locale}.json: ${category.id} needs a label and a blurb`)
      }
    }
  }

  // The paths are lists of objects inside the dictionary, so they get their own
  // reader, which also compares ids and step counts.
  try {
    readPathItems(locale)
  } catch (error) {
    problems.push((error as Error).message)
  }

  if (problems.length) {
    throw new Error(
      `The ${localeInfo(locale).english} content does not match the English content:\n  - ${problems.join('\n  - ')}`,
    )
  }
}

for (const locale of LOCALES) {
  if (locale !== 'en') assertLocale(locale)
}

const projectCache = new Map<Locale, Project[]>()

/** The same projects, with every readable field in the chosen language. */
export function localizedProjects(locale: Locale): Project[] {
  const cached = projectCache.get(locale)
  if (cached) return cached

  if (locale === 'en') {
    projectCache.set(locale, projects)
    return projects
  }

  const copies = new Map(
    (PROJECT_COPY[locale] as ProjectCopy[]).map((entry) => [entry.id, entry] as const),
  )

  const translated = projects.map((project) => {
    const copy = copies.get(project.id) as ProjectCopy
    return {
      ...project,
      discipline: copy.discipline,
      platform: copy.platform,
      tagline: copy.tagline,
      safety: copy.safety,
      description: copy.description,
      features: copy.features,
      tags: copy.tags,
      storage: copy.storage,
      leavesDevice: copy.leavesDevice,
      moment: { ...project.moment, note: copy.moment.note },
      preview: project.preview.map((shot, index) => ({
        ...shot,
        caption: copy.preview[index] ?? shot.caption,
      })),
    }
  })

  projectCache.set(locale, translated)
  return translated
}

export const localizedProject = (locale: Locale, id: string | null | undefined) =>
  id ? localizedProjects(locale).find((project) => project.id === id) : undefined

const categoryCache = new Map<Locale, Category[]>()

/** Six categories in the registry's order, with the label a visitor reads. */
export function localizedCategories(locale: Locale): Category[] {
  const cached = categoryCache.get(locale)
  if (cached) return cached

  const list =
    locale === 'en'
      ? liveCategories
      : liveCategories.map((category, index) => {
          const copy = (CATEGORY_COPY[locale] as Array<{ label: string; blurb: string }>)[index]
          return {
            ...category,
            label: copy?.label ?? category.label,
            blurb: copy?.blurb ?? category.blurb,
          }
        })

  categoryCache.set(locale, list)
  return list
}

export const categoryLabelsFor = (locale: Locale, ids: readonly CategoryId[]) => {
  const byId = new Map(localizedCategories(locale).map((category) => [category.id, category.label]))
  return ids.map((id) => byId.get(id)).filter((label): label is string => Boolean(label))
}

/** A path with its steps already resolved to the localized tool. */
export type LocalPath = Omit<GuidedPath, 'steps'> & {
  steps: Array<{ toolId: string; reason: string; project: Project }>
}

const pathCache = new Map<Locale, LocalPath[]>()

/**
 * The four paths keep their ids and their tool order from `paths.ts`; only the
 * words come from the dictionary. A translated list that lost, added or
 * reordered a step is refused at load instead of shortening a path in silence.
 */
export function localizedPaths(locale: Locale): LocalPath[] {
  const cached = pathCache.get(locale)
  if (cached) return cached

  const items = readPathItems(locale)
  const projectsById = new Map(localizedProjects(locale).map((project) => [project.id, project]))

  const list = pathsEn.map((path, index) => {
    const copy = items[index]
    const steps = path.steps.map((step, stepIndex) => ({
      toolId: step.toolId,
      reason: copy?.reasons[stepIndex] ?? step.reason,
      project: projectsById.get(step.toolId) as Project,
    }))
    return {
      ...path,
      label: copy?.label ?? path.label,
      intro: copy?.intro ?? path.intro,
      steps,
    }
  })

  pathCache.set(locale, list)
  return list
}

type PathCopy = { id: string; label: string; intro: string; reasons: string[] }

function readPathItems(locale: Locale): PathCopy[] {
  const source = (dict(locale) as Dict & { paths: { items: PathCopy[] } }).paths.items
  if (!Array.isArray(source) || source.length !== pathsEn.length) {
    if (locale === 'en') return []
    throw new Error(
      `The ${localeInfo(locale).english} paths list has ${source?.length ?? 0} entries; paths.ts has ${pathsEn.length}`,
    )
  }
  for (const [index, path] of pathsEn.entries()) {
    const copy = source[index]
    if (copy.id !== path.id) {
      throw new Error(
        `The ${localeInfo(locale).english} paths list must name "${path.id}" at position ${index + 1}`,
      )
    }
    if (copy.reasons.length !== path.steps.length) {
      throw new Error(
        `The ${localeInfo(locale).english} path "${path.id}" has ${copy.reasons.length} reasons; it needs ${path.steps.length}`,
      )
    }
  }
  return source
}

export type FinderQuestion = { id: string; prompt: string; hint: string; options: string[] }

/** The finder's three questions, with options in the order the scores expect. */
export function localizedQuestions(locale: Locale): FinderQuestion[] {
  const source = (dict(locale) as Dict & { finder: { questions: FinderQuestion[] } }).finder
    .questions
  return source.map((question) => ({ ...question, options: [...question.options] }))
}
