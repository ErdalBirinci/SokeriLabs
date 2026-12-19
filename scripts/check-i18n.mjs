#!/usr/bin/env node
/**
 * Every page on this site exists in six languages. Half a translation is worse
 * than none: a missing feature line, a missing caption or a missing interface
 * label shows up as a blank space on exactly one page, and nothing else in the
 * build would notice.
 *
 * This check compares every language with English before a build can publish:
 *
 *   - `projects.<code>.json` carries every tool, in the same order, with the
 *     same number of features, tags and captions;
 *   - `categories.<code>.json` and `limits.<code>.json` name every id, and
 *     nothing else;
 *   - the dictionary has every key the English one has, no extra key, no empty
 *     string, and the same placeholders ({count}, {name}, …);
 *   - the finder's questions and options in every language have the same count
 *     and order as the scoring table in `src/data/toolFinder.ts`;
 *   - every key the components ask for exists in the English dictionary;
 *   - the generated-page copy exists in every language with the same keys;
 *   - a language that publishes its own legal documents really has those files.
 *
 * Run it from `npm run build`, so a missing line fails the build rather than a
 * visitor's page.
 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import ts from 'typescript'
import { LEGAL_LOCALES, PAGE_LOCALES, localeInfo, pageCopy } from './page-copy.mjs'

const failures = []
const fail = (message) => failures.push(message)

const readJson = async (path) => {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    fail(`${path} is missing or is not valid JSON (${error.message})`)
    return null
  }
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0

const placeholders = (value) =>
  [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(', ')

/** Walks both dictionaries in step: same keys, same list lengths, same slots. */
function compareShape(english, translated, path, language) {
  if (Array.isArray(english)) {
    if (!Array.isArray(translated)) {
      fail(`${path}: expected a list in ${language}`)
      return
    }
    if (english.length !== translated.length) {
      fail(`${path}: ${translated.length} entries in ${language}, ${english.length} in English`)
    }
    english.forEach((item, index) => compareShape(item, translated[index], `${path}.${index}`, language))
    return
  }
  if (english && typeof english === 'object') {
    if (!translated || typeof translated !== 'object' || Array.isArray(translated)) {
      fail(`${path}: expected an object in ${language}`)
      return
    }
    for (const key of Object.keys(english)) {
      if (!(key in translated)) fail(`${path}.${key}: missing from ${language}`)
      else compareShape(english[key], translated[key], `${path}.${key}`, language)
    }
    for (const key of Object.keys(translated)) {
      if (!(key in english)) fail(`${path}.${key}: not in the English dictionary`)
    }
    return
  }
  if (typeof translated !== typeof english) {
    fail(`${path}: expected a ${typeof english} in ${language}`)
    return
  }
  if (typeof english === 'string') {
    if (!isText(translated)) fail(`${path}: empty string in ${language}`)
    if (placeholders(english) !== placeholders(translated)) {
      fail(
        `${path}: placeholders differ (English: ${placeholders(english) || 'none'}, ${language}: ${placeholders(translated) || 'none'})`,
      )
    }
  }
}

/**
 * The finder stores scores by option position, so the dictionary must list the
 * same number of options in the same order. English labels must also match the
 * scoring table word for word. Reads the TypeScript table through a quick
 * transpile so this check runs on every supported Node version.
 */
async function readFinderQuestions() {
  try {
    const source = await readFile('src/data/toolFinder.ts', 'utf8')
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    const url = `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
    const module = await import(url)
    if (!Array.isArray(module.questions)) throw new Error('questions is not exported')
    return module.questions
  } catch (error) {
    fail(`src/data/toolFinder.ts could not be read for the finder check (${error.message})`)
    return null
  }
}

const finderQuestions = await readFinderQuestions()

/** Every language must line up with the scoring table, option by option. */
function checkFinderQuestions(dictionary, locale) {
  if (!finderQuestions) return
  const questions = dictionary?.finder?.questions
  if (!Array.isArray(questions)) {
    fail(`i18n.${locale}.finder.questions is missing`)
    return
  }
  if (questions.length !== finderQuestions.length) {
    fail(
      `i18n.${locale}.finder has ${questions.length} questions; src/data/toolFinder.ts has ${finderQuestions.length}`,
    )
    return
  }
  finderQuestions.forEach((question, questionIndex) => {
    const copy = questions[questionIndex]
    if (!copy || copy.id !== question.id) {
      fail(
        `i18n.${locale}.finder question ${questionIndex + 1} must be "${question.id}", not "${copy?.id}"`,
      )
      return
    }
    if (locale === 'en') {
      if (copy.prompt !== question.prompt) {
        fail(`i18n.en.finder.${question.id}.prompt does not match src/data/toolFinder.ts`)
      }
      if (copy.hint !== question.hint) {
        fail(`i18n.en.finder.${question.id}.hint does not match src/data/toolFinder.ts`)
      }
    }
    const options = copy.options
    if (!Array.isArray(options)) {
      fail(`i18n.${locale}.finder.${question.id}.options is missing`)
      return
    }
    if (options.length !== question.options.length) {
      fail(
        `i18n.${locale}.finder.${question.id} has ${options.length} options; src/data/toolFinder.ts has ${question.options.length}`,
      )
      return
    }
    question.options.forEach((option, optionIndex) => {
      const label = options[optionIndex]
      if (!isText(label)) {
        fail(`i18n.${locale}.finder.${question.id} option ${optionIndex + 1} is empty`)
        return
      }
      if (locale === 'en' && label !== option.label) {
        fail(
          `i18n.en.finder.${question.id} option ${optionIndex + 1} is "${label}"; src/data/toolFinder.ts has "${option.label}"`,
        )
      }
    })
  })
}

/* ------------------------------------------------------------ project content */

const projects = (await readJson('src/data/projects.json')) ?? []
const categories = (await readJson('src/data/categories.json')) ?? []
const limits = (await readJson('src/data/limits.json')) ?? {}
const en = await readJson('src/i18n/en.json')
if (en) checkFinderQuestions(en, 'en')

for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const language = localeInfo(locale).english

  const projectsCopy = (await readJson(`src/data/projects.${locale}.json`)) ?? []
  const categoriesCopy = (await readJson(`src/data/categories.${locale}.json`)) ?? []
  const limitsCopy = (await readJson(`src/data/limits.${locale}.json`)) ?? {}

  if (projectsCopy.length !== projects.length) {
    fail(`projects.${locale}.json has ${projectsCopy.length} tools; projects.json has ${projects.length}`)
  }

  for (const [index, project] of projects.entries()) {
    const copy = projectsCopy[index]
    if (!copy) {
      fail(`projects.${locale}.json has no entry at position ${index + 1} (${project.id})`)
      continue
    }
    if (copy.id !== project.id) {
      fail(`projects.${locale}.json position ${index + 1} is "${copy.id}"; projects.json says "${project.id}"`)
      continue
    }
    for (const field of ['discipline', 'platform', 'tagline', 'safety', 'description', 'storage', 'leavesDevice']) {
      if (!isText(copy[field])) fail(`${project.id}: the ${language} ${field} is missing`)
    }
    if (!isText(copy.moment?.note)) fail(`${project.id}: the ${language} moment note is missing`)
    if (!Array.isArray(copy.features) || copy.features.length !== project.features.length) {
      fail(`${project.id}: ${copy.features?.length ?? 0} ${language} features, expected ${project.features.length}`)
    } else if (copy.features.some((feature) => !isText(feature))) {
      fail(`${project.id}: a ${language} feature is empty`)
    }
    if (!Array.isArray(copy.tags) || copy.tags.length !== project.tags.length) {
      fail(`${project.id}: ${copy.tags?.length ?? 0} ${language} tags, expected ${project.tags.length}`)
    }
    if (!Array.isArray(copy.preview) || copy.preview.length !== project.preview.length) {
      fail(`${project.id}: ${copy.preview?.length ?? 0} ${language} captions, expected ${project.preview.length}`)
    } else if (copy.preview.some((caption) => !isText(caption))) {
      fail(`${project.id}: a ${language} caption is empty`)
    }
  }

  if (categoriesCopy.length !== categories.length) {
    fail(`categories.${locale}.json has ${categoriesCopy.length} categories; categories.json has ${categories.length}`)
  }
  for (const [index, category] of categories.entries()) {
    const copy = categoriesCopy[index]
    if (!copy || copy.id !== category.id) {
      fail(`categories.${locale}.json must name "${category.id}" at position ${index + 1}`)
      continue
    }
    if (!isText(copy.label) || !isText(copy.blurb)) {
      fail(`categories.${locale}.json: ${category.id} needs a label and a blurb`)
    }
  }

  for (const project of projects) {
    if (!isText(limitsCopy[project.id])) fail(`limits.${locale}.json: ${project.id} has no limit sentence`)
  }
  for (const key of Object.keys(limitsCopy)) {
    if (!(key in limits)) fail(`limits.${locale}.json: "${key}" is not a tool`)
  }
  for (const key of Object.keys(limits)) {
    if (!(key in limitsCopy)) fail(`limits.${locale}.json: "${key}" is missing`)
  }

  const dictionary = await readJson(`src/i18n/${locale}.json`)
  if (en && dictionary) {
    compareShape(en, dictionary, `i18n.${locale}`, language)
    checkFinderQuestions(dictionary, locale)
  }
}

/* ------------------------------------------------------------------ interface */

/** Every string the dictionary can return, and every list it can return. */
const known = new Set()
const listKeys = new Set()

function collect(source, prefix = '') {
  if (Array.isArray(source)) {
    listKeys.add(prefix)
    source.forEach((value, index) => collect(value, `${prefix}.${index}`))
    return
  }
  if (source && typeof source === 'object') {
    for (const [key, value] of Object.entries(source)) {
      collect(value, prefix ? `${prefix}.${key}` : key)
    }
    return
  }
  known.add(prefix)
}

if (en) collect(en)

const components = await readdir('src/components')
const sources = [
  ...components.map((name) => join('src/components', name)),
  'src/App.tsx',
  'src/lib/health.ts',
  'src/lib/capabilities.ts',
]

for (const path of sources) {
  if (!path.endsWith('.tsx') && !path.endsWith('.ts')) continue
  const text = await readFile(path, 'utf8')
  for (const match of text.matchAll(/\bt\('([a-zA-Z0-9_.]+)'/g)) {
    if (!known.has(match[1])) fail(`${path}: "${match[1]}" is not a string key in src/i18n/en.json`)
  }
  for (const match of text.matchAll(/\blist\('([a-zA-Z0-9_.]+)'/g)) {
    if (!listKeys.has(match[1])) fail(`${path}: "${match[1]}" is not a list key in src/i18n/en.json`)
  }
}

/* -------------------------------------------------------------- generated copy */

for (const locale of PAGE_LOCALES) {
  const copy = pageCopy(locale)
  for (const [key, value] of Object.entries(copy)) {
    if (typeof value === 'string' && !isText(value)) fail(`page copy ${locale}.${key} is empty`)
  }
}

const englishKeys = Object.keys(pageCopy('en')).sort().join(',')
for (const locale of PAGE_LOCALES) {
  const keys = Object.keys(pageCopy(locale)).sort().join(',')
  if (keys !== englishKeys) fail(`page copy for "${locale}" does not have the same keys as English`)
}

/* --------------------------------------------------------------- legal pages */

const LEGAL = ['privacy.html', 'disclaimer.html', 'accessibility.html', 'clinic/one-pager.html']
for (const locale of LEGAL_LOCALES) {
  for (const file of LEGAL) {
    const path = locale === 'en' ? `public/${file}` : `public/${locale}/${file}`
    let page
    try {
      page = await readFile(path, 'utf8')
    } catch {
      fail(`${path} is missing, so the ${locale} pages would link to nothing`)
      continue
    }
    // A translated legal page that lost the regulation or the device position
    // would still look complete. These two identifiers and the six-language
    // alternates are what make it a legal page rather than a translation.
    // The two documents that state the full device position must carry the
    // regulation and the American regulator, as the English originals do.
    if (file === 'disclaimer.html' || file === 'clinic/one-pager.html') {
      if (!page.includes('2017/745')) fail(`${path}: the (EU) 2017/745 regulation is missing`)
      if (!/FDA/.test(page)) fail(`${path}: the FDA position is missing`)
    }
    if (file !== 'accessibility.html' && !page.includes('2017/745')) {
      fail(`${path}: the (EU) 2017/745 regulation is missing`)
    }
    if (!page.includes(`<html lang="${localeInfo(locale).htmlLang}">`)) {
      fail(`${path}: the html lang is not ${localeInfo(locale).htmlLang}`)
    }
    for (const other of PAGE_LOCALES) {
      if (!page.includes(`hreflang="${other}"`)) fail(`${path}: no hreflang for ${other}`)
    }
  }
}

/* ---------------------------------------------------------------------- result */

if (failures.length) {
  console.error('The languages do not match:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `${projects.length} tools, ${categories.length} categories and ${known.size} interface strings are complete in ${PAGE_LOCALES.length} languages (${PAGE_LOCALES.join(', ')}).`,
)
