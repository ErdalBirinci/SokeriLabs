#!/usr/bin/env node
/**
 * A hash on the hub is not a page: it cannot be shared as a card, read without
 * JavaScript or found by a search engine. After Vite builds the hub, this writes
 * one static page per tool from the same projects.json, plus an index, a
 * sitemap and the ItemList that names every tool.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { analytics, analyticsLoader, hasAnalytics } from './analytics.mjs'
import { changelogPage } from './changelog-page.mjs'
import { trafficPage } from './traffic-page.mjs'
import { toolCount, toolCountWord, toolCountWordCapitalized } from './tool-count.mjs'

const DIST = 'dist'
const BASE = '/SokeriLabs/'
const SITE = 'https://erdalbirinci.github.io'
const PROJECTS = 'src/data/projects.json'

const projects = JSON.parse(await readFile(PROJECTS, 'utf8'))
const categories = JSON.parse(await readFile('src/data/categories.json', 'utf8'))
const categoryLabel = (id) => categories.find((category) => category.id === id)?.label
const versions = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
const limits = JSON.parse(await readFile('src/data/limits.json', 'utf8'))
// Optional: written by the weekly live check, absent until it has run once.
const live = await readFile('public/live.json', 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => null)
// Optional: written by the traffic fetch before the build, empty until the
// counter has been connected.
const traffic = await readFile('public/traffic.json', 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => null)
const hub = await readFile(join(DIST, 'index.html'), 'utf8')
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

const date = (value) =>
  value ? new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null

function page(project) {
  const url = `${SITE}${BASE}tools/${project.id}/`
  const entry = versions[project.id]
  const liveEntry = live?.tools?.[project.id]
  const licence = project.licence ?? null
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

  const position = projects.findIndex((item) => item.id === project.id)
  const previous = projects[(position - 1 + projects.length) % projects.length]
  const next = projects[(position + 1) % projects.length]
  const related = projects
    .filter(
      (item) =>
        item.id !== project.id && item.categories.some((category) => project.categories.includes(category)),
    )
    .slice(0, 2)
  const relatedLinks = related
    .map(
      (item) => `            <a href="${BASE}tools/${item.id}/">
              <strong>${escapeHtml(item.name)}</strong>
              <span>${escapeHtml(item.tagline)}</span>
            </a>`,
    )
    .join('\n')

  const data = [
    ['Help with', project.categories.map(categoryLabel).filter(Boolean).join(', ')],
    ['The moment', `${clock(project.moment.hour)} — ${project.moment.note}`],
    ['Runs on', project.platform],
    ['Stored in', project.storage],
    ['Leaves your device', project.leavesDevice],
    ['Device status', 'Not CE-marked, UKCA-marked or FDA-cleared'],
    [
      'Live check',
      liveEntry
        ? liveEntry.reachable
          ? `Reachable on ${date(live.checked)}`
          : `No answer on ${date(live.checked)}`
        : null,
    ],
    ['Version', entry?.version ? `v${entry.version}` : 'Not published'],
    ['Licence', licence ?? 'Not published'],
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
    applicationCategory: 'HealthApplication',
    operatingSystem: project.platform,
    url,
    codeRepository: project.repo,
    sameAs: project.live,
    ...(licence === 'MIT' ? { license: 'https://opensource.org/licenses/MIT' } : {}),
    author: { '@type': 'Person', name: 'Erdal Birinci' },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  }

  return `<!doctype html>
<html lang="en">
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
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Sokeri Labs" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(`${project.name} — ${project.tagline}`)}" />
    <meta property="og:description" content="${escapeHtml(truncate(project.description, 190))}" />
    <meta property="og:image" content="${SITE}${BASE}share/${project.id}.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(`${project.name} — ${project.tagline}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${json(structured)}</script>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${BASE}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${BASE}#projects">← All ${projects.length} tools</a>
      </div>
    </header>

    <main class="tp" id="main">
        <p class="tp__eyebrow">
          ${escapeHtml(project.discipline)} · ${clock(project.moment.hour)} · ${escapeHtml(project.moment.note)}
        </p>
        <h1 class="tp__title">${escapeHtml(project.name)}</h1>
        <p class="tp__tagline">${escapeHtml(project.tagline)}</p>
        <p class="tp__platform">${escapeHtml(project.platform)}</p>

        <div class="tp__actions">
          <a class="btn btn--primary" href="${project.tryLink}" target="_blank" rel="noreferrer">Try it <span aria-hidden="true">↗</span></a>
          <a class="btn btn--ghost" href="${project.docsLink}" target="_blank" rel="noreferrer">How it works</a>
          <a class="btn btn--ghost" href="${project.repo}" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
        </div>

        <h2 class="tp__h2">Screens</h2>
        <div class="tp__gallery">
${shots}
        </div>

        <div class="tp__body">
          <div>
            <p class="tp__desc">${escapeHtml(project.description)}</p>
            <p class="tp__safety">
              <strong>Limits</strong>
              ${escapeHtml(project.safety)}
            </p>
            <ul class="tp__features">
${features}
            </ul>
          </div>
          <dl class="tp__data">
${data}
          </dl>
        </div>

        <h2 class="tp__h2">More tools</h2>
        <nav class="tp__more" aria-label="More tools">
          <div class="tp__more-group">
            <span class="tp__more-label">Related tools</span>
${relatedLinks}
          </div>
          <div class="tp__more-group tp__more-pager">
            <a href="${BASE}tools/${previous.id}/"><span aria-hidden="true">←</span> ${escapeHtml(previous.name)}</a>
            <a href="${BASE}tools/${next.id}/">${escapeHtml(next.name)} <span aria-hidden="true">→</span></a>
          </div>
        </nav>

        <p class="tp__back" style="margin-top: 32px">
          <a href="${BASE}#projects">← Back to the hub</a> ·
          <a href="${BASE}privacy.html">Privacy</a> ·
          <a href="${BASE}accessibility.html">Accessibility</a> ·
          <a href="${BASE}disclaimer.html">Disclaimer and limits</a>
        </p>
    </main>

    <div class="tp__dock">
      <a class="btn btn--primary" href="${project.tryLink}" target="_blank" rel="noreferrer">Try ${escapeHtml(project.name)} <span aria-hidden="true">↗</span></a>
      <a class="btn btn--ghost" href="${BASE}">All tools</a>
    </div>

    <footer class="tp__foot">
        <p>
          ${escapeHtml(project.name)} is a personal, independent project${licence === 'MIT' ? ', free and MIT-licensed' : ''}. It is not a
          certified medical device: no CE mark under Regulation (EU) 2017/745, no UKCA mark, no FDA clearance, and no clinical
          evaluation has been published for it. Nothing here is medical advice, and nothing on this page replaces your diabetes
          team, your sensor's alarms or emergency services.${date(entry?.updated) ? ` Last repository update ${date(entry.updated)}.` : ''}
        </p>
    </footer>
  </body>
</html>
`
}

function limitsPage() {
  const rows = projects
    .map(
      (project) => `            <tr>
              <th scope="row"><a href="${BASE}tools/${project.id}/">${escapeHtml(project.name)}</a></th>
              <td>${escapeHtml(limits[project.id] ?? '')}</td>
              <td>Not CE/UKCA/FDA cleared</td>
              <td>${escapeHtml(project.storage)}</td>
              <td>${escapeHtml(project.leavesDevice)}</td>
            </tr>`,
    )
    .join('\n')

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>What these tools cannot do — Sokeri Labs</title>
    <meta name="description" content="One honest limit for each of the ${toolCountWord} Sokeri tools: what it does not do, where its data stays and its device status." />
    <meta name="color-scheme" content="light dark" />
    ${themeScript}
    <link rel="canonical" href="${SITE}${BASE}limits.html" />
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${BASE}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${BASE}">← Home</a>
      </div>
    </header>

    <main class="tp" id="main">
        <p class="tp__eyebrow">The limits</p>
        <h1 class="tp__title">What these tools cannot do</h1>
        <p class="tp__tagline">${toolCountWordCapitalized} small tools, and one honest list of the lines they do not cross.</p>

        <div class="tp__body">
          <div>
            <p class="tp__desc">
              Each tool states its own limits in its own screens. This page puts them side by side, so you can
              see what a tool will not do before you rely on it. The list follows the same order as the hub.
            </p>
            <p class="tp__safety">
              <strong>Not a medical device</strong>
              None of these projects is a certified medical device: no CE mark under Regulation (EU) 2017/745, no
              UKCA mark and no FDA clearance. Nothing here is medical advice. Four tools return dosing-related
              estimates, and each says plainly that the estimate is educational and must be checked with your
              diabetes team.
            </p>
          </div>
        </div>

        <div class="limits-table__wrap">
          <table class="limits-table">
            <caption>One row per tool. Data stays on your device unless the last column says otherwise.</caption>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">What it does not do</th>
                <th scope="col">Device status</th>
                <th scope="col">Data stays</th>
                <th scope="col">Leaves your device</th>
              </tr>
            </thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>

        <p class="tp__back" style="margin-top: 32px">
          <a href="${BASE}disclaimer.html">Disclaimer and limits</a> ·
          <a href="${BASE}privacy.html">Privacy</a> ·
          <a href="${BASE}accessibility.html">Accessibility</a> ·
          <a href="${BASE}clinic/one-pager.html">Clinic one-pager</a>
        </p>
        <p class="tp__back">Corrections and safety reports: <a href="mailto:erdalbirinci@gmail.com">erdalbirinci@gmail.com</a>.</p>
    </main>

    <footer class="tp__foot">
      <p>
        The tools are personal, independent and educational. They do not replace your diabetes team, your
        sensor's alarms or emergency services.
      </p>
    </footer>
  </body>
</html>
`
}

async function write(path, contents) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, contents)
}

for (const project of projects) {
  await write(join(DIST, 'tools', project.id, 'index.html'), page(project))
}

await write(join(DIST, 'limits.html'), limitsPage())

const list = projects
  .map(
    (project) => `        <a href="${BASE}tools/${project.id}/">
          <strong>${escapeHtml(project.name)}</strong>
          <span>${clock(project.moment.hour)} · ${escapeHtml(project.discipline)} — ${escapeHtml(project.tagline)}</span>
          <span>${project.categories.map(categoryLabel).filter(Boolean).map(escapeHtml).join(' · ')}</span>
        </a>`,
  )
  .join('\n')

await write(
  join(DIST, 'tools', 'index.html'),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Every tool — Sokeri Labs</title>
    <meta name="description" content="All ${projects.length} Sokeri tools, each with its own page: what it does, where it runs and what it stores." />
    <link rel="canonical" href="${SITE}${BASE}tools/" />
    <link rel="icon" href="${BASE}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${BASE}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${BASE}">← Home</a>
      </div>
      <main>
        <p class="tp__eyebrow">The index</p>
        <h1 class="tp__title">Every tool</h1>
        <p class="tp__tagline">${projects.length} small tools, one moment each.</p>
        <p><a class="tp__back" href="${BASE}changelog/" style="display: inline-block; margin-top: 8px">Changelog →</a></p>
        <div class="tp__list">
${list}
        </div>
    </main>
  </body>
</html>
`,
)

await write(
  join(DIST, 'changelog', 'index.html'),
  changelogPage({ projects, versions, live, base: BASE, site: SITE, cssHref }),
)

const today = new Date().toISOString().slice(0, 10)
const urls = [
  `${SITE}${BASE}`,
  `${SITE}${BASE}tools/`,
  `${SITE}${BASE}changelog/`,
  ...projects.map((project) => `${SITE}${BASE}tools/${project.id}/`),
  `${SITE}${BASE}privacy.html`,
  `${SITE}${BASE}disclaimer.html`,
  `${SITE}${BASE}accessibility.html`,
  `${SITE}${BASE}disclaimer-tr.html`,
  `${SITE}${BASE}clinic/one-pager.html`,
  `${SITE}${BASE}limits.html`,
]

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
  numberOfItems: projects.length,
  itemListElement: projects.map((project, index) => ({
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

// The dashboard lives at /traffic/ with no link from the site, no sitemap entry
// and a robots.txt line, so the numbers stay with the publisher.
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

console.log(
  `Wrote ${projects.length} tool pages, the limits page, the tools index, the changelog, the traffic page, sitemap.xml and the ItemList, and gave every page the counter.`,
)
