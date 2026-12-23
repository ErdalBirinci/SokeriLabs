#!/usr/bin/env node
/**
 * A hash on the hub is not a page: it cannot be shared as a card, read without
 * JavaScript or found by a search engine. After Vite builds the hub, this writes
 * one static page per tool from the same projects.json, plus an index, a
 * sitemap and the ItemList that names every tool.
 *
 * Every page is written in every language: English at the site root and the
 * other five under `/<code>/`. Each language reads `projects.<code>.json`,
 * `categories.<code>.json` and `limits.<code>.json`, which carry the same ids in
 * the same order, so a page cannot exist in one language only.
 */
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { analytics, analyticsLoader, hasAnalytics } from './analytics.mjs'
import { changelogPage } from './changelog-page.mjs'
import { trafficPage } from './traffic-page.mjs'
import { toolCount, toolCountWord, toolCountWordCapitalized } from './tool-count.mjs'
import {
  LEGAL_LOCALES,
  PAGE_LOCALES,
  fill,
  formatDate,
  legalPrefix,
  localeInfo,
  localePrefix,
  pageCopy,
} from './page-copy.mjs'

const DIST = 'dist'
const BASE = '/SokeriLabs/'
const SITE = 'https://erdalbirinci.github.io'
const PROJECTS = 'src/data/projects.json'

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const shareName = (project) => project.name.toLowerCase().replace(/[^a-z0-9]+/g, '')

const projectsEn = await readJson(PROJECTS)
const categoriesEn = await readJson('src/data/categories.json')
const limitsEn = await readJson('src/data/limits.json')
const sourcesEn = await readJson('src/data/sources.json')
const versions = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
// Optional: written by the weekly live check, absent until it has run once.
const live = await readFile('public/live.json', 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => null)
// Optional: written by the traffic fetch before the build, empty until our own
// counter has been deployed and its address is set.
const traffic = await readFile('public/traffic.json', 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => null)
const hub = await readFile(join(DIST, 'index.html'), 'utf8')
const dictionaries = Object.fromEntries(
  await Promise.all(
    PAGE_LOCALES.map(async (locale) => [locale, await readJson(`src/i18n/${locale}.json`)]),
  ),
)
const themeScript = `<script>(function(){try{var stored=localStorage.getItem('sokeri-theme');var dark=stored?stored==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(dark)document.documentElement.dataset.theme='dark'}catch(error){}})();</script>`

// Vite renames the stylesheet on every build, so the generated pages borrow the
// exact link the hub was given instead of guessing a hashed name.
const cssHref =
  hub.match(/<link[^>]+href="([^"]+\.css)"/)?.[1] ?? `${BASE}assets/index.css`

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c')

/** Cut at a word boundary, so a share card never ends mid-word. */
const truncate = (value, limit) => {
  if (value.length <= limit) return value
  const cut = value.slice(0, limit)
  const space = cut.lastIndexOf(' ')
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[.,;:]$/, '')}…`
}

const clock = (hour) =>
  `${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`

/**
 * A translated record replaces the words a visitor reads and keeps every fact
 * the builder links to: the id, the screenshots, the addresses and the colours.
 */
function localize(project, copy, locale) {
  const file = `projects.${locale}.json`
  if (!copy || copy.id !== project.id) {
    throw new Error(`${file} must carry "${project.id}" in the same position as projects.json`)
  }
  if (copy.features.length !== project.features.length) {
    throw new Error(`${project.id}: ${file} has ${copy.features.length} features, expected ${project.features.length}`)
  }
  if (copy.preview.length !== project.preview.length) {
    throw new Error(`${project.id}: ${file} has ${copy.preview.length} captions, expected ${project.preview.length}`)
  }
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
    preview: project.preview.map((shot, index) => ({ ...shot, caption: copy.preview[index] })),
  }
}

const DATA = { en: { projects: projectsEn, categories: categoriesEn, limits: limitsEn } }

for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const projects = await readJson(`src/data/projects.${locale}.json`)
  const categories = await readJson(`src/data/categories.${locale}.json`)
  const limits = await readJson(`src/data/limits.${locale}.json`)
  if (projects.length !== projectsEn.length) {
    throw new Error(`projects.${locale}.json has ${projects.length} tools; projects.json has ${projectsEn.length}`)
  }
  if (categories.length !== categoriesEn.length) {
    throw new Error(`categories.${locale}.json has ${categories.length} categories; categories.json has ${categoriesEn.length}`)
  }
  for (const [index, category] of categoriesEn.entries()) {
    if (categories[index]?.id !== category.id) {
      throw new Error(`categories.${locale}.json must name "${category.id}" at position ${index + 1}`)
    }
  }
  DATA[locale] = {
    projects: projectsEn.map((project, index) => localize(project, projects[index], locale)),
    categories,
    limits,
  }
}

/** The address a page exists at in a language. */
const address = (locale, path) => `${BASE}${localePrefix(locale)}${path}`

const hreflang = (path) =>
  [
    ...PAGE_LOCALES.map(
      (locale) => `<link rel="alternate" hreflang="${locale}" href="${SITE}${address(locale, path)}" />`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${SITE}${address('en', path)}" />`,
  ].join('\n    ')

/**
 * Six languages do not fit in a row of links, so the generated pages carry a
 * disclosure: a summary that names the current language and a list of the rest.
 * It needs no JavaScript, and a keyboard opens it like any other control.
 */
const languageSwitch = (locale, path, copy) => `        <details class="langmenu">
          <summary aria-label="${escapeHtml(`${copy.languageAria}: ${localeInfo(locale).label}`)}">${escapeHtml(localeInfo(locale).label)}</summary>
          <ul>
${PAGE_LOCALES.map(
  (code) =>
    `            <li><a href="${address(code, path)}" hreflang="${code}" lang="${localeInfo(code).htmlLang}"${code === locale ? ' aria-current="page"' : ''}>${escapeHtml(localeInfo(code).label)}</a></li>`,
).join('\n')}
          </ul>
        </details>`

/** The header every generated page shares: brand, back link, language. */
const header = (locale, copy, backHref, backLabel, path) => `    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${BASE}${localePrefix(locale)}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${backHref}">${escapeHtml(backLabel)}</a>
${languageSwitch(locale, path, copy)}
      </div>
    </header>`

function page(project, locale, all, categories, limits, copy) {
  const prefix = localePrefix(locale)
  const path = `tools/${project.id}/`
  const url = `${SITE}${BASE}${prefix}${path}`
  const entry = versions[project.id]
  const liveEntry = live?.tools?.[project.id]
  const licence = project.licence ?? null
  const categoryLabel = (id) => categories.find((category) => category.id === id)?.label
  const shots = project.preview
    .map(
      (shot, index) => `        <figure class="tp__shot">
          <img src="${BASE}preview/${shot.file}" alt="${escapeHtml(`${project.name}: ${shot.caption}`)}"${
            index === 0 ? ' fetchpriority="high"' : ' loading="lazy"'
          } decoding="async" />
          <figcaption>${escapeHtml(shot.caption)}</figcaption>
        </figure>`,
    )
    .join('\n')

  const features = project.features
    .map((feature) => `          <li>${escapeHtml(feature)}</li>`)
    .join('\n')

  const position = all.findIndex((item) => item.id === project.id)
  const previous = all[(position - 1 + all.length) % all.length]
  const next = all[(position + 1) % all.length]
  const related = all
    .filter(
      (item) =>
        item.id !== project.id && item.categories.some((category) => project.categories.includes(category)),
    )
    .slice(0, 2)
  const relatedLinks = related
    .map(
      (item) => `            <a href="${BASE}${prefix}tools/${item.id}/">
              <strong>${escapeHtml(item.name)}</strong>
              <span>${escapeHtml(item.tagline)}</span>
            </a>`,
    )
    .join('\n')

  const liveDate = live?.checked ? formatDate(locale, live.checked) : null
  const updated = formatDate(locale, entry?.updated)

  // Where the numbers come from, for the five tools that return a dose-ish
  // figure: the document that fixes each number, its year, and the day the tool
  // was last checked against it.
  const sources = sourcesEn.tools?.[project.id] ?? null
  const sourcesBlock = sources
    ? `            <section class="tp__sources">
              <h2 class="tp__h2">${escapeHtml(copy.sources)}</h2>
              <p class="tp__sources-intro">${escapeHtml(sources.kind === 'own' ? copy.sourcesOwn : copy.sourcesGuideline)}</p>
              <ul class="tp__source-list">
${sources.sources
  .map(
    (source) =>
      `                <li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.name)}</a> <span aria-hidden="true">·</span> ${source.year}</li>`,
  )
  .join('\n')}
              </ul>
              <p class="tp__sources-date">${escapeHtml(fill(copy.sourcesChecked, { date: formatDate(locale, sources.reviewed) }))}</p>
            </section>
`
    : ''

  const data = [
    [copy.helpWith, project.categories.map(categoryLabel).filter(Boolean).join(', ')],
    [copy.moment, `${clock(project.moment.hour)} — ${project.moment.note}`],
    [copy.runsOn, project.platform],
    [copy.storedIn, project.storage],
    [copy.leavesDevice, project.leavesDevice],
    [copy.deviceStatus, copy.deviceStatusValue],
    [
      copy.liveCheck,
      liveEntry && liveDate
        ? fill(liveEntry.reachable ? copy.reachable : copy.noAnswer, { date: liveDate })
        : null,
    ],
    [copy.version, entry?.version ? `v${entry.version}` : copy.notPublished],
    [copy.licence, licence ?? copy.notPublished],
  ]
    .filter(([, value]) => Boolean(value))
    .map(
      ([term, value]) =>
        `          <div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(value)}</dd></div>`,
    )
    .join('\n')

  const structured = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: project.name,
    description: project.tagline,
    inLanguage: copy.htmlLang,
    applicationCategory: 'HealthApplication',
    operatingSystem: project.platform,
    url,
    codeRepository: project.repo,
    sameAs: project.live,
    ...(live?.checked ? { dateModified: live.checked } : {}),
    ...(licence === 'MIT' ? { license: 'https://opensource.org/licenses/MIT' } : {}),
    author: { '@type': 'Person', name: 'Erdal Birinci' },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  }

  return `<!doctype html>
<html lang="${copy.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(project.name)} — ${escapeHtml(project.discipline)} · Sokeri Labs</title>
    <meta name="description" content="${escapeHtml(truncate(`${project.tagline} ${project.platform}. ${project.description}`, 190))}" />
    <meta name="theme-color" content="#F6F2EA" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#131110" media="(prefers-color-scheme: dark)" />
    <meta name="color-scheme" content="light dark" />
    ${themeScript}
    <link rel="canonical" href="${url}" />
    ${hreflang(path)}
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Sokeri Labs" />
    <meta property="og:locale" content="${localeInfo(locale).ogLocale}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(`${project.name} — ${project.tagline}`)}" />
    <meta property="og:description" content="${escapeHtml(truncate(project.description, 190))}" />
    <meta property="og:image" content="${SITE}${BASE}share/${shareName(project)}.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(`${project.name} — ${project.tagline}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${json(structured)}</script>
  </head>
  <body>
    <a class="skip-link" href="#main">${escapeHtml(copy.skip)}</a>
${header(locale, copy, `${BASE}${prefix}#projects`, fill(copy.backAllTools, { count: all.length }), path)}

    <main class="tp" id="main">
        <p class="tp__eyebrow">
          ${escapeHtml(project.discipline)} · ${clock(project.moment.hour)} · ${escapeHtml(project.moment.note)}
        </p>
        <h1 class="tp__title">${escapeHtml(project.name)}</h1>
        <p class="tp__tagline">${escapeHtml(project.tagline)}</p>
        <p class="tp__platform">${escapeHtml(project.platform)}</p>

        <div class="tp__actions">
          <a class="btn btn--primary" href="${project.tryLink}" target="_blank" rel="noreferrer">${escapeHtml(copy.tryIt)} <span aria-hidden="true">↗</span></a>
          <a class="btn btn--ghost" href="${project.docsLink}" target="_blank" rel="noreferrer">${escapeHtml(copy.howItWorks)}</a>
          <a class="btn btn--ghost" href="${project.repo}" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
          <button type="button" class="btn btn--ghost" data-copy-link data-label="${escapeHtml(copy.copyLink)}" data-copied="${escapeHtml(copy.linkCopied)}" data-failed="${escapeHtml(copy.linkCopyFailed)}">${escapeHtml(copy.copyLink)}</button>
        </div>

        <h2 class="tp__h2">${escapeHtml(copy.screens)}</h2>
        <div class="tp__gallery">
${shots}
        </div>

        <div class="tp__body">
          <div>
            <p class="tp__desc">${escapeHtml(project.description)}</p>
            <p class="tp__safety">
              <strong>${escapeHtml(copy.limits)}</strong>
              ${escapeHtml(project.safety)}
            </p>
            <ul class="tp__features">
${features}
            </ul>
${sourcesBlock}
          </div>
          <dl class="tp__data">
${data}
          </dl>
        </div>

        <h2 class="tp__h2">${escapeHtml(copy.moreTools)}</h2>
        <nav class="tp__more" aria-label="${escapeHtml(copy.moreTools)}">
          <div class="tp__more-group">
            <span class="tp__more-label">${escapeHtml(copy.related)}</span>
${relatedLinks}
          </div>
          <div class="tp__more-group tp__more-pager">
            <a href="${BASE}${prefix}tools/${previous.id}/"><span aria-hidden="true">←</span> ${escapeHtml(previous.name)}</a>
            <a href="${BASE}${prefix}tools/${next.id}/">${escapeHtml(next.name)} <span aria-hidden="true">→</span></a>
          </div>
        </nav>

        <p class="tp__back" style="margin-top: 32px">
          <a href="${BASE}${prefix}#projects">${escapeHtml(copy.backToHub)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}privacy.html">${escapeHtml(copy.privacy)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}accessibility.html">${escapeHtml(copy.accessibility)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}disclaimer.html">${escapeHtml(copy.disclaimer)}</a>
        </p>
    </main>

    <div class="tp__dock">
      <a class="btn btn--primary" href="${project.tryLink}" target="_blank" rel="noreferrer">${escapeHtml(fill(copy.tryName, { name: project.name }))} <span aria-hidden="true">↗</span></a>
      <a class="btn btn--ghost" href="${BASE}${prefix}">${escapeHtml(copy.allTools)}</a>
    </div>

    <footer class="tp__foot">
        <p>
          ${escapeHtml(
            fill(copy.footer, {
              name: project.name,
              mit: licence === 'MIT' ? copy.mitSuffix : '',
              update: updated ? fill(copy.updateSuffix, { date: updated }) : '',
            }),
          )}
        </p>
    </footer>
    <script src="${BASE}copy-link.js" defer></script>
  </body>
</html>
`
}

function limitsPage(locale, all, limits, copy) {
  const prefix = localePrefix(locale)
  const path = 'limits.html'
  const url = `${SITE}${BASE}${prefix}${path}`
  const rows = all
    .map(
      (project) => `            <tr>
              <th scope="row"><a href="${BASE}${prefix}tools/${project.id}/">${escapeHtml(project.name)}</a></th>
              <td>${escapeHtml(limits[project.id] ?? '')}</td>
              <td>${escapeHtml(copy.notCleared)}</td>
              <td>${escapeHtml(project.storage)}</td>
              <td>${escapeHtml(project.leavesDevice)}</td>
            </tr>`,
    )
    .join('\n')

  return `<!doctype html>
<html lang="${copy.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(copy.limitsTitle)} — Sokeri Labs</title>
    <meta name="description" content="${escapeHtml(fill(copy.limitsTagline, { count: toolCountWord }))}" />
    <meta name="color-scheme" content="light dark" />
    ${themeScript}
    <link rel="canonical" href="${url}" />
    ${hreflang(path)}
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:locale" content="${localeInfo(locale).ogLocale}" />
  </head>
  <body>
    <a class="skip-link" href="#main">${escapeHtml(copy.skip)}</a>
${header(locale, copy, `${BASE}${prefix}`, copy.backHome, path)}

    <main class="tp" id="main">
        <p class="tp__eyebrow">${escapeHtml(copy.limitsEyebrow)}</p>
        <h1 class="tp__title">${escapeHtml(copy.limitsTitle)}</h1>
        <p class="tp__tagline">${escapeHtml(fill(copy.limitsTagline, { count: toolCountWordCapitalized }))}</p>

        <div class="tp__body">
          <div>
            <p class="tp__desc">${escapeHtml(copy.limitsIntro)}</p>
            <p class="tp__safety">
              <strong>${escapeHtml(copy.limitsNotADevice)}</strong>
              ${escapeHtml(copy.limitsNotADeviceBody)}
            </p>
          </div>
        </div>

        <div class="limits-table__wrap">
          <table class="limits-table">
            <caption>${escapeHtml(copy.limitsCaption)}</caption>
            <thead>
              <tr>
                <th scope="col">${escapeHtml(copy.colTool)}</th>
                <th scope="col">${escapeHtml(copy.colCannot)}</th>
                <th scope="col">${escapeHtml(copy.colStatus)}</th>
                <th scope="col">${escapeHtml(copy.colStays)}</th>
                <th scope="col">${escapeHtml(copy.colLeaves)}</th>
              </tr>
            </thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>

        <p class="tp__back" style="margin-top: 32px">
          <a href="${BASE}${legalPrefix(locale)}disclaimer.html">${escapeHtml(copy.disclaimer)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}privacy.html">${escapeHtml(copy.privacy)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}accessibility.html">${escapeHtml(copy.accessibility)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}clinic/one-pager.html">${escapeHtml(copy.clinic)}</a>
        </p>
        <p class="tp__back">${escapeHtml(copy.contact)} <a href="mailto:erdalbirinci@gmail.com">erdalbirinci@gmail.com</a>.</p>
    </main>

    <footer class="tp__foot">
      <p>${escapeHtml(copy.limitsFooter)}</p>
    </footer>
  </body>
</html>
`
}

function toolsIndex(locale, all, categories, copy) {
  const prefix = localePrefix(locale)
  const path = 'tools/'
  const url = `${SITE}${BASE}${prefix}${path}`
  const label = (id) => categories.find((category) => category.id === id)?.label
  const list = all
    .map(
      (project) => `        <a href="${BASE}${prefix}tools/${project.id}/">
          <strong>${escapeHtml(project.name)}</strong>
          <span>${clock(project.moment.hour)} · ${escapeHtml(project.discipline)} — ${escapeHtml(project.tagline)}</span>
          <span>${escapeHtml(project.categories.map(label).filter(Boolean).join(' · '))}</span>
        </a>`,
    )
    .join('\n')

  return `<!doctype html>
<html lang="${copy.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(copy.indexTitle)} — Sokeri Labs</title>
    <meta name="description" content="${escapeHtml(fill(copy.indexTagline, { count: all.length }))}" />
    <link rel="canonical" href="${url}" />
    ${hreflang(path)}
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:locale" content="${localeInfo(locale).ogLocale}" />
  </head>
  <body>
    <a class="skip-link" href="#main">${escapeHtml(copy.skip)}</a>
${header(locale, copy, `${BASE}${prefix}`, copy.backHome, path)}
      <main>
        <p class="tp__eyebrow">${escapeHtml(copy.indexEyebrow)}</p>
        <h1 class="tp__title">${escapeHtml(copy.indexTitle)}</h1>
        <p class="tp__tagline">${escapeHtml(fill(copy.indexTagline, { count: all.length }))}</p>
        <p><a class="tp__back" href="${BASE}${prefix}changelog/" style="display: inline-block; margin-top: 8px">${escapeHtml(copy.changelogLink)}</a></p>
        <div class="tp__list">
${list}
        </div>
    </main>
  </body>
</html>
`
}

function comparePage(locale, all, limits, copy) {
  const prefix = localePrefix(locale)
  const path = 'compare/'
  const url = `${SITE}${BASE}${prefix}${path}`
  const rows = all
    .map(
      (project) => `            <tr>
              <th scope="row"><a href="${BASE}${prefix}tools/${project.id}/">${escapeHtml(project.name)}</a></th>
              <td>${escapeHtml(project.tagline)}<br /><span class="compare-table__platform">${escapeHtml(project.platform)}</span></td>
              <td>${escapeHtml(limits[project.id] ?? '')}</td>
              <td>${escapeHtml(project.storage)}</td>
            </tr>`,
    )
    .join('\n')

  return `<!doctype html>
<html lang="${copy.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(copy.compareTitle)} — Sokeri Labs</title>
    <meta name="description" content="${escapeHtml(fill(copy.compareTagline, { count: all.length }))}" />
    <meta name="color-scheme" content="light dark" />
    ${themeScript}
    <link rel="canonical" href="${url}" />
    ${hreflang(path)}
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:locale" content="${localeInfo(locale).ogLocale}" />
  </head>
  <body>
    <a class="skip-link" href="#main">${escapeHtml(copy.skip)}</a>
${header(locale, copy, `${BASE}${prefix}`, copy.backHome, path)}

    <main class="tp" id="main">
        <p class="tp__eyebrow">${escapeHtml(copy.compareEyebrow)}</p>
        <h1 class="tp__title">${escapeHtml(copy.compareTitle)}</h1>
        <p class="tp__tagline">${escapeHtml(fill(copy.compareTagline, { count: all.length }))}</p>

        <div class="tp__body">
          <div>
            <p class="tp__desc">${escapeHtml(copy.compareIntro)}</p>
          </div>
        </div>

        <div class="limits-table__wrap">
          <table class="limits-table compare-table">
            <caption>${escapeHtml(copy.compareCaption)}</caption>
            <thead>
              <tr>
                <th scope="col">${escapeHtml(copy.colTool)}</th>
                <th scope="col">${escapeHtml(copy.colDoes)}</th>
                <th scope="col">${escapeHtml(copy.colCannot)}</th>
                <th scope="col">${escapeHtml(copy.colStays)}</th>
              </tr>
            </thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>

        <p class="tp__back" style="margin-top: 32px">
          <a href="${BASE}${legalPrefix(locale)}disclaimer.html">${escapeHtml(copy.disclaimer)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}privacy.html">${escapeHtml(copy.privacy)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}accessibility.html">${escapeHtml(copy.accessibility)}</a> ·
          <a href="${BASE}${legalPrefix(locale)}clinic/one-pager.html">${escapeHtml(copy.clinic)}</a>
        </p>
    </main>

    <footer class="tp__foot">
      <p>${escapeHtml(copy.compareFooter)}</p>
      <figure class="tp__qr">
        <img src="${BASE}qr/home.svg" alt="" width="88" height="88" loading="lazy" />
        <figcaption>${escapeHtml(copy.qrHome)}</figcaption>
      </figure>
    </footer>
  </body>
</html>
`
}

async function write(path, contents) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, contents)
}

for (const locale of PAGE_LOCALES) {
  const copy = pageCopy(locale)
  const prefix = localePrefix(locale)
  const { projects, categories, limits } = DATA[locale]

  for (const project of projects) {
    await write(join(DIST, prefix, 'tools', project.id, 'index.html'), page(project, locale, projects, categories, limits, copy))
  }

  await write(join(DIST, prefix, 'limits.html'), limitsPage(locale, projects, limits, copy))
  await write(join(DIST, prefix, 'compare', 'index.html'), comparePage(locale, projects, limits, copy))
  await write(join(DIST, prefix, 'tools', 'index.html'), toolsIndex(locale, projects, categories, copy))

  await write(
    join(DIST, prefix, 'changelog', 'index.html'),
    changelogPage({
      locale,
      copy,
      projects,
      versions,
      live,
      base: BASE,
      site: SITE,
      cssHref,
      prefix,
      legal: legalPrefix(locale),
      hreflang: hreflang('changelog/'),
      languageSwitch: languageSwitch(locale, 'changelog/', copy),
    }),
  )
}

const today = new Date().toISOString().slice(0, 10)
const urls = []

for (const locale of PAGE_LOCALES) {
  const prefix = localePrefix(locale)
  urls.push(
    `${SITE}${BASE}${prefix}`,
    `${SITE}${BASE}${prefix}tools/`,
    `${SITE}${BASE}${prefix}changelog/`,
    ...projectsEn.map((project) => `${SITE}${BASE}${prefix}tools/${project.id}/`),
    `${SITE}${BASE}${prefix}limits.html`,
    `${SITE}${BASE}${prefix}compare/`,
  )
}

// The legal documents exist in English and Turkish. The other four languages
// link to the English copies, so only those two sets belong here.
for (const legal of LEGAL_LOCALES) {
  const prefix = legalPrefix(legal)
  urls.push(
    `${SITE}${BASE}${prefix}privacy.html`,
    `${SITE}${BASE}${prefix}disclaimer.html`,
    `${SITE}${BASE}${prefix}accessibility.html`,
    `${SITE}${BASE}${prefix}clinic/one-pager.html`,
  )
}

await write(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`,
)

// The hub already ranks; this only tells a crawler what the ${toolCount} pages are.
const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Sokeri Labs tools',
  numberOfItems: projectsEn.length,
  itemListElement: projectsEn.map((project, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: project.name,
    url: `${SITE}${BASE}tools/${project.id}/`,
  })),
}

if (!hub.includes('application/ld+json')) {
  await writeFile(
    join(DIST, 'index.html'),
    hub.replace('</head>', `    <script type="application/ld+json">${json(itemList)}</script>\n  </head>`),
  )
}

// Every language gets the same bundle at its own address, so a reload, a
// bookmark and a shared link all keep the language without a query string. The
// markup carries that language's title and description for a crawler that runs
// no JavaScript.
const hubSource = await readFile(join(DIST, 'index.html'), 'utf8')

// A language other than English is its own chunk. The hub copy for that
// language asks the browser to fetch the chunk at the same time as the entry
// bundle, so the first paint does not wait for a second round trip. The file
// name carries a hash, and the manifest Vite writes is the only place it is
// written down.
const manifest = JSON.parse(await readFile(join(DIST, '.vite', 'manifest.json'), 'utf8'))

function languagePreload(locale) {
  const entry = manifest[`src/i18n/bundles/${locale}.ts`]
  if (!entry) {
    throw new Error(
      `the build has no ${locale} language chunk, so /${locale}/ would wait for a second request.`,
    )
  }
  return `<link rel="modulepreload" href="${BASE}${entry.file}" crossorigin="anonymous" />`
}

for (const locale of PAGE_LOCALES) {
  if (locale === 'en') continue
  const info = localeInfo(locale)
  const dictionary = dictionaries[locale]
  const title = escapeHtml(fill(dictionary.meta.title, { count: projectsEn.length }))
  const description = escapeHtml(fill(dictionary.meta.description, { count: projectsEn.length }))
  const english = `${SITE}${BASE}`
  const url = `${SITE}${BASE}${localePrefix(locale)}`
  const alternates = PAGE_LOCALES.filter((code) => code !== locale)
    .map((code) => `<meta property="og:locale:alternate" content="${localeInfo(code).ogLocale}" />`)
    .join('\n    ')

  let localized = hubSource
  localized = localized.replace('<html lang="en">', `<html lang="${info.htmlLang}">`)
  localized = localized.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
  localized = localized.replace(
    `<link rel="canonical" href="${english}" />`,
    `<link rel="canonical" href="${url}" />`,
  )
  localized = localized.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${description}" />`,
  )
  localized = localized.replace(
    `<meta property="og:url" content="${english}" />`,
    `<meta property="og:url" content="${url}" />`,
  )
  localized = localized.replace(
    /\n\s*<meta property="og:locale:alternate" content="[^"]*" \/>/g,
    '',
  )
  localized = localized.replace(
    '<meta property="og:locale" content="en_GB" />',
    `<meta property="og:locale" content="${info.ogLocale}" />\n    ${alternates}`,
  )
  localized = localized.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${title}" />`,
  )
  localized = localized.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${description}" />`,
  )

  if (!localized.includes(`<html lang="${info.htmlLang}">`)) {
    throw new Error(
      `The ${info.english} hub could not be built from dist/index.html, so a reload at /${locale}/ would fall back to English.`,
    )
  }

  const preload = languagePreload(locale)
  if (!localized.includes(preload)) {
    localized = localized.replace('</head>', `    ${preload}\n  </head>`)
  }

  await write(join(DIST, localePrefix(locale), 'index.html'), localized)
}

// The dashboard lives at /traffic/ with no link from the site, no sitemap entry
// and a robots.txt line, so the numbers stay with the publisher.
// A plain summary for people who ask an AI assistant where to start. Every
// address in it is one of the published pages; check:pages verifies the list.
const llms = `# Sokeri Labs

> Small tools for type 1 diabetes, none of them a server. ${projectsEn.length} independent, free, MIT-licensed tools; the tools have no account, no analytics and no backend, and each keeps its data on the reader's own device.

## Pages

- [All tools](${SITE}${BASE}tools/): one line for each tool
- [Compare the tools](${SITE}${BASE}compare/): what each tool does, what it cannot do and where its data stays
- [What these tools cannot do](${SITE}${BASE}limits.html): the stated limits of each tool
- [Changelog](${SITE}${BASE}changelog/): what changed on the site
- [Privacy](${SITE}${BASE}privacy.html): the visit counter, the cookies and the reader's rights
- [Source code](https://github.com/ErdalBirinci/SokeriLabs)
- [.sokeri.json format](https://github.com/ErdalBirinci/SokeriLabs/blob/main/docs/format/sokeri-format.md): the open file format the tools share

## Tools

${projectsEn.map((project) => `- [${project.name}](${SITE}${BASE}tools/${project.id}/): ${project.tagline} (${project.platform}. Stored in: ${project.storage})`).join('\n')}

None of these tools is a certified medical device, and nothing on the site is medical advice.
`
await write(join(DIST, 'llms.txt'), llms)

await write(join(DIST, 'traffic', 'index.html'), trafficPage({ traffic, analytics }))

// Every page counts itself, and the guard is added in one place: a page written
// by a template and a page copied straight from public/ both get it, once.
const tag = analyticsLoader()

async function addAnalytics(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      await addAnalytics(path)
      continue
    }
    if (!entry.name.endsWith('.html')) continue
    // The traffic page is the one page that does not count itself.
    if (/[\\/]traffic[\\/]index\.html$/.test(path)) continue
    const html = await readFile(path, 'utf8')
    if (hasAnalytics(html) || !html.includes('</head>')) continue
    // The count request is made by the guard's own script, so it must stay
    // outside the HTML that a browser parses as markup.
    await writeFile(path, html.replace('</head>', `    ${tag}\n  </head>`))
  }
}

await addAnalytics(DIST)

// The brand film is linked from the closing section. It is copied here from
// docs/video so the repository keeps one copy of each file; check-budget.mjs
// gives the video folder its own ceiling because no page loads it until a
// visitor clicks Watch or Download.
const FILM = ['SokeriLabs-Brand-Film-120s.mp4', 'SokeriLabs-Brand-Film-120s.srt']
for (const file of FILM) {
  await mkdir(join(DIST, 'video'), { recursive: true })
  await copyFile(join('docs', 'video', file), join(DIST, 'video', file))
}

console.log(
  `Wrote ${projectsEn.length} tool pages in ${PAGE_LOCALES.length} languages, the limits and compare pages, the tools indexes, the changelogs, the traffic page, sitemap.xml and the ItemList, and gave every page the counter.`,
)
