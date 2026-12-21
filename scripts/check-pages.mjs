#!/usr/bin/env node
/**
 * The per-tool pages, the sitemap and the ItemList are written after Vite
 * finishes, so nothing in the repository would notice one of them missing or
 * pointing at a stylesheet that no longer exists. This checks the built output
 * against the same projects.json the page was generated from.
 */
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { LEGAL_LOCALES, PAGE_LOCALES, localeInfo, localePrefix, pageCopy } from './page-copy.mjs'
import { toolCountWord, toolCountWordCapitalized } from './tool-count.mjs'

const DIST = 'dist'
const SITE = 'https://erdalbirinci.github.io/SokeriLabs'
const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const categories = JSON.parse(await readFile('src/data/categories.json', 'utf8'))
const versions = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
const live = await readFile('public/live.json', 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => null)
const failures = []
const shareName = (project) => project.name.toLowerCase().replace(/[^a-z0-9]+/g, '')

const date = (value) =>
  value
    ? new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

// A category nobody uses renders an empty filter, and a tool without one cannot
// be found by problem at all — both are silent failures in the browser.
const categoryIds = new Set(categories.map((category) => category.id))
const usedCategories = new Set()
for (const project of projects) {
  if (!Array.isArray(project.categories) || !project.categories.length) {
    failures.push(`${project.id}: no categories, so it cannot be found by problem`)
    continue
  }
  if (new Set(project.categories).size !== project.categories.length) {
    failures.push(`${project.id}: a category is listed twice`)
  }
  for (const id of project.categories) {
    if (!categoryIds.has(id)) failures.push(`${project.id}: "${id}" is not a category in categories.json`)
    usedCategories.add(id)
  }
}
for (const category of categories) {
  if (!usedCategories.has(category.id)) {
    failures.push(`categories.json: "${category.id}" has no tools, so its filter would be empty`)
  }
}

const exists = async (path) => {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

const hub = await readFile(join(DIST, 'index.html'), 'utf8')
const hubCss = hub.match(/<link[^>]+href="([^"]+\.css)"/)?.[1] ?? ''

if (!hub.includes('"@type":"ItemList"')) failures.push('dist/index.html has no ItemList structured data')
if (hub.includes('__TOOL_COUNT__')) failures.push('dist/index.html still has an unreplaced tool-count token')
if (!hub.includes(`<title>Sokeri Labs — ${projects.length} small tools`)) {
  failures.push(`the hub title does not use the current tool count (${projects.length})`)
}
if (!hub.includes(`${toolCountWordCapitalized} independent tools`)) {
  failures.push(`the hub meta description does not use "${toolCountWordCapitalized}"`)
}
if (hubCss && !(await exists(join(DIST, hubCss.replace(/^\/SokeriLabs\//, ''))))) {
  failures.push(`the hub links ${hubCss}, which is not in dist`)
}

for (const project of projects) {
  const file = join(DIST, 'tools', project.id, 'index.html')
  if (!(await exists(file))) {
    failures.push(`dist/tools/${project.id}/index.html is missing`)
    continue
  }
  const page = await readFile(file, 'utf8')
  if (!page.includes(project.name)) failures.push(`${project.id}: the page does not name the tool`)
  if (!page.includes(`${project.id}/`)) failures.push(`${project.id}: the canonical URL is wrong`)
  if (!page.includes('application/ld+json')) failures.push(`${project.id}: no structured data`)
  const needs = project.categories
    .map((id) => categories.find((category) => category.id === id)?.label)
    .filter(Boolean)
    .map(escapeHtml)
    .join(', ')
  if (!page.includes(`<dt>Help with</dt><dd>${needs}</dd>`)) {
    failures.push(`${project.id}: the page does not list its categories`)
  }
  const licence = project.licence ?? 'Not published'
  if (!page.includes(`<dt>Licence</dt><dd>${licence}</dd>`)) {
    failures.push(`${project.id}: the licence row does not say ${licence}`)
  }
  for (const shot of project.preview) {
    if (!page.includes(shot.file)) failures.push(`${project.id}: screenshot ${shot.file} is not on the page`)
  }
  if (!(await exists(join(DIST, 'share', `${shareName(project)}.jpg`)))) {
    failures.push(`${project.id}: dist/share/${shareName(project)}.jpg is missing`)
  }
  if (!page.includes(`property="og:image" content="${SITE}/share/${shareName(project)}.jpg"`)) {
    failures.push(`${project.id}: the page does not point og:image at its share card`)
  }
  const liveEntry = live?.tools?.[project.id]
  if (live && !liveEntry) {
    failures.push(`live.json has no entry for ${project.id}`)
  } else if (liveEntry) {
    const sentence = liveEntry.reachable
      ? `Reachable on ${date(live.checked)}`
      : `No answer on ${date(live.checked)}`
    if (!page.includes(`<dt>Live check</dt><dd>${sentence}</dd>`)) {
      failures.push(`${project.id}: the live check row does not say "${sentence}"`)
    }
  }
  if (hubCss && !page.includes(hubCss)) failures.push(`${project.id}: the page does not use the built stylesheet`)
}

// Every language: the same checks against its own data, so a page that lost its
// title, its categories or its canonical address cannot ship in one language.
for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const info = localeInfo(locale)
  const copy = pageCopy(locale)
  const prefix = localePrefix(locale)
  const projectsCopy = JSON.parse(await readFile(`src/data/projects.${locale}.json`, 'utf8'))
  const categoriesCopy = JSON.parse(await readFile(`src/data/categories.${locale}.json`, 'utf8'))
  const sourceLabel = (id) => categoriesCopy.find((category) => category.id === id)?.label

  const hubFile = join(DIST, prefix, 'index.html')
  if (!(await exists(hubFile))) {
    failures.push(`dist/${prefix}index.html is missing, so a ${info.english} reload would fall back to English`)
  } else {
    const page = await readFile(hubFile, 'utf8')
    if (!page.includes(`<html lang="${info.htmlLang}">`)) {
      failures.push(`dist/${prefix}index.html is not declared as ${info.htmlLang}`)
    }
    if (!page.includes(`<link rel="canonical" href="${SITE}/${prefix}" />`)) {
      failures.push(`dist/${prefix}index.html has no canonical ${info.english} address`)
    }
    if (!page.includes('hreflang="en"')) {
      failures.push(`dist/${prefix}index.html does not link the English hub`)
    }
  }

  for (const [index, project] of projects.entries()) {
    const projectCopy = projectsCopy[index]
    if (!projectCopy) continue
    const file = join(DIST, prefix, 'tools', project.id, 'index.html')
    if (!(await exists(file))) {
      failures.push(`dist/${prefix}tools/${project.id}/index.html is missing`)
      continue
    }
    const page = await readFile(file, 'utf8')
    if (!page.includes(`<html lang="${info.htmlLang}">`)) {
      failures.push(`${project.id} (${locale}): wrong language declaration`)
    }
    if (!page.includes(`<link rel="canonical" href="${SITE}/${prefix}tools/${project.id}/" />`)) {
      failures.push(`${project.id} (${locale}): the canonical URL is wrong`)
    }
    if (!page.includes(`hreflang="${locale}"`)) failures.push(`${project.id} (${locale}): no ${locale} hreflang`)
    if (!page.includes(escapeHtml(projectCopy.tagline))) {
      failures.push(`${project.id} (${locale}): the tagline is not on the page`)
    }
    const needs = project.categories.map(sourceLabel).filter(Boolean).map(escapeHtml).join(', ')
    if (!page.includes(`<dt>${escapeHtml(copy.helpWith)}</dt><dd>${needs}</dd>`)) {
      failures.push(`${project.id} (${locale}): the page does not list its categories in ${info.english}`)
    }
    for (const feature of projectCopy.features) {
      if (!page.includes(escapeHtml(feature))) failures.push(`${project.id} (${locale}): a feature line is missing`)
    }
    if (hubCss && !page.includes(hubCss)) {
      failures.push(`${project.id} (${locale}): the page does not use the built stylesheet`)
    }
  }

  for (const path of [`${prefix}tools/index.html`, `${prefix}limits.html`, `${prefix}compare/index.html`, `${prefix}changelog/index.html`]) {
    if (!(await exists(join(DIST, path)))) failures.push(`dist/${path} is missing`)
  }

  const localeCompare = join(DIST, prefix, 'compare', 'index.html')
  if (await exists(localeCompare)) {
    const page = await readFile(localeCompare, 'utf8')
    const limitsCopy = JSON.parse(await readFile(`src/data/limits.${locale}.json`, 'utf8'))
    if (!page.includes(`<html lang="${info.htmlLang}">`)) {
      failures.push(`${prefix}compare/index.html is not declared as ${info.htmlLang}`)
    }
    if (!page.includes(`<link rel="canonical" href="${SITE}/${prefix}compare/" />`)) {
      failures.push(`the ${info.english} compare page has no canonical ${info.english} address`)
    }
    for (const [index, project] of projects.entries()) {
      const projectCopy = projectsCopy[index]
      if (!page.includes(`tools/${project.id}/`)) failures.push(`the ${info.english} compare page does not link ${project.id}`)
      if (!projectCopy) continue
      if (!page.includes(escapeHtml(projectCopy.tagline))) {
        failures.push(`${project.id}: the ${info.english} compare page has no tagline`)
      }
      if (!page.includes(escapeHtml(limitsCopy[project.id] ?? ''))) {
        failures.push(`${project.id}: the ${info.english} compare page has no limit sentence`)
      }
    }
  }

  const localeLimits = join(DIST, prefix, 'limits.html')
  if (await exists(localeLimits)) {
    const page = await readFile(localeLimits, 'utf8')
    for (const project of projects) {
      if (!page.includes(`tools/${project.id}/`)) {
        failures.push(`the ${info.english} limits page does not link ${project.id}`)
      }
    }
    if (!page.includes(escapeHtml(copy.notCleared))) {
      failures.push(`the ${info.english} limits page has no device status`)
    }
    if (!page.includes('mailto:erdalbirinci@gmail.com')) {
      failures.push(`the ${info.english} limits page has no contact address`)
    }
    if (hubCss && !page.includes(hubCss)) {
      failures.push(`the ${info.english} limits page does not use the built stylesheet`)
    }
  }
}

const toolsIndex = join(DIST, 'tools', 'index.html')
if (!(await exists(toolsIndex))) {
  failures.push('dist/tools/index.html is missing')
} else {
  const page = await readFile(toolsIndex, 'utf8')
  for (const project of projects) {
    if (!page.includes(`tools/${project.id}/`)) failures.push(`the tools index does not link ${project.id}`)
  }
}

const changelog = join(DIST, 'changelog', 'index.html')
if (!(await exists(changelog))) {
  failures.push('dist/changelog/index.html is missing')
} else {
  const page = await readFile(changelog, 'utf8')
  if (!page.includes(`<link rel="canonical" href="${SITE}/changelog/" />`)) {
    failures.push('the changelog has no canonical URL')
  }
  if (hubCss && !page.includes(hubCss)) failures.push('the changelog does not use the built stylesheet')
  // Checked per row, not by presence anywhere on the page: seven tools publish
  // v1.0.0, so one missing version would otherwise be hidden by another row.
  for (const project of projects) {
    const href = `${project.repo}/releases`
    const occurrences = page.split(`href="${href}"`).length - 1
    if (occurrences !== 1) {
      failures.push(`the changelog has ${occurrences} rows for ${project.name}, expected 1`)
      continue
    }
    const row = page.slice(page.indexOf(`href="${href}"`)).split('</a>')[0]
    const entry = versions[project.id] ?? {}
    if (entry.version && !row.includes(`v${entry.version}`)) {
      failures.push(`the changelog row for ${project.name} does not show its published version (${entry.version})`)
    }
    if (entry.source && !row.includes(`version from ${entry.source}`)) {
      failures.push(`the changelog row for ${project.name} does not say where its version came from`)
    }
    const liveEntry = live?.tools?.[project.id]
    if (liveEntry && !liveEntry.reachable && !row.includes(`No answer on ${date(live.checked)}`)) {
      failures.push(`the changelog row for ${project.name} does not say it did not answer`)
    }
  }
}

const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8').catch(() => '')
for (const project of projects) {
  if (!sitemap.includes(`tools/${project.id}/`)) failures.push(`sitemap.xml does not list ${project.id}`)
}
if (!sitemap.includes(`${SITE}/changelog/`)) failures.push('sitemap.xml does not list the changelog')
for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const prefix = localePrefix(locale)
  for (const project of projects) {
    if (!sitemap.includes(`/${prefix}tools/${project.id}/`)) {
      failures.push(`sitemap.xml does not list the ${locale} page of ${project.id}`)
    }
  }
  for (const path of [`/${prefix}`, `/${prefix}tools/`, `/${prefix}limits.html`, `/${prefix}compare/`, `/${prefix}changelog/`]) {
    if (!sitemap.includes(`${SITE}${path}`)) failures.push(`sitemap.xml does not list ${path}`)
  }
}
for (const locale of LEGAL_LOCALES) {
  const prefix = localePrefix(locale)
  for (const file of ['privacy.html', 'disclaimer.html', 'accessibility.html']) {
    if (!sitemap.includes(`${SITE}/${prefix}${file}`)) {
      failures.push(`sitemap.xml does not list /${prefix}${file}`)
    }
  }
}

const limitsFile = join(DIST, 'limits.html')
if (!(await exists(limitsFile))) {
  failures.push('dist/limits.html is missing')
} else {
  const page = await readFile(limitsFile, 'utf8')
  for (const project of projects) {
    if (!page.includes(project.name)) failures.push(`the limits page does not list ${project.name}`)
  }
  if (!page.includes('Not CE/UKCA/FDA cleared')) failures.push('the limits page has no device status column')
  if (!page.includes(`${toolCountWordCapitalized} small tools`)) {
    failures.push(`the limits page does not use the current tool count (${toolCountWordCapitalized})`)
  }
  if (!page.includes('mailto:erdalbirinci@gmail.com')) failures.push('the limits page has no contact address')
  if (hubCss && !page.includes(hubCss)) failures.push('the limits page does not use the built stylesheet')
}
if (!sitemap.includes(`${SITE}/limits.html`)) failures.push('sitemap.xml does not list the limits page')
if (!sitemap.includes(`${SITE}/compare/`)) failures.push('sitemap.xml does not list the compare page')

{
  const llmsPath = join(DIST, 'llms.txt')
  if (!(await exists(llmsPath))) {
    failures.push('dist/llms.txt is missing')
  } else {
    const llms = await readFile(llmsPath, 'utf8')
    for (const project of projects) {
      if (!llms.includes(`${SITE}/tools/${project.id}/`)) {
        failures.push(`llms.txt does not list ${project.id}`)
      }
    }
    for (const page of ['compare/', 'limits.html', 'privacy.html']) {
      if (!llms.includes(`${SITE}/${page}`)) failures.push(`llms.txt does not link ${page}`)
    }
  }
}

// The traffic page is for the publisher alone. A sitemap entry, an indexable
// page or a dropped robots line would publish the numbers by accident, so each
// of those is checked rather than remembered.
const traffic = join(DIST, 'traffic', 'index.html')
if (!(await exists(traffic))) {
  failures.push('dist/traffic/index.html is missing')
} else {
  const page = await readFile(traffic, 'utf8')
  if (!page.includes('content="noindex, nofollow, noarchive"')) {
    failures.push('the traffic page does not ask search engines to stay out')
  }
  // "Right now" is only as fresh as the snapshot, so the page must carry the
  // stamp it was built from and the check that looks for a newer one.
  if (!page.includes('data-snapshot=')) failures.push('the traffic page has no snapshot stamp')
  if (!page.includes("traffic.json?check=")) failures.push('the traffic page never looks for a newer snapshot')
  if (!page.includes('views this hour')) failures.push('the traffic page has no current-hour figure')
  if (!page.includes('/live')) failures.push('the traffic page never asks the counter for the live figures')
  if (!page.includes('sokeri-visitor')) failures.push('the traffic page does not say what the visitor id is')
}
if (sitemap.includes('/traffic/')) failures.push('sitemap.xml lists the traffic page, which is meant to stay unlisted')
const robots = await readFile(join(DIST, 'robots.txt'), 'utf8').catch(() => '')
if (!robots.includes('Disallow: /SokeriLabs/traffic/')) failures.push('robots.txt does not disallow the traffic page')

for (const project of projects) {
  if (!(project.id in versions)) failures.push(`versions.json has no entry for ${project.id}`)
}

if (failures.length) {
  console.error('Generated pages are incomplete:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `${projects.length} tool pages, the tools index, the changelog, their share cards and live rows, sitemap.xml and the ItemList match the project list.`,
)
