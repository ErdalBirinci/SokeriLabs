/**
 * The changelog is a snapshot of what the repositories publish, not a release
 * diary. `public/versions.json` carries, for every tool, the version its own
 * `status.json` or `package.json` states, that file's name, and the date GitHub
 * reports for the repository's last push. Those are the only facts on the page;
 * nothing here guesses a release date, a feature or a plan.
 *
 * A release-by-release log would need each repository's full commit history at
 * build time. GitHub Pages builds from a shallow checkout and the build must not
 * depend on the network, so each row links to the authoritative history in its
 * own repository instead of copying entries that could drift.
 */
import { fill, formatDate } from './page-copy.mjs'

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

export function changelogPage({
  locale,
  copy,
  projects,
  versions,
  live,
  base,
  site,
  cssHref,
  prefix,
  legal,
  hreflang,
  languageSwitch,
}) {
  const date = (value) => formatDate(locale, value)

  const rows = projects
    .map((project, index) => ({ project, index, entry: versions[project.id] ?? {} }))
    // Newest repository first; the registry order breaks a tie so a snapshot
    // where every push shares a date is still stable and readable.
    .sort((a, b) => (b.entry.updated ?? '').localeCompare(a.entry.updated ?? '') || a.index - b.index)
    .map(({ project, entry }) => {
      const updated = date(entry.updated)
      const liveEntry = live?.tools?.[project.id]
      const facts = [
        entry.version ? `v${entry.version}` : null,
        updated ? fill(copy.lastUpdate, { date: updated }) : copy.noUpdate,
        entry.source ? fill(copy.versionFrom, { source: entry.source }) : null,
        liveEntry && !liveEntry.reachable ? fill(copy.noAnswer, { date: date(live.checked) }) : null,
      ]
        .filter(Boolean)
        .join(' · ')
      return `        <a href="${project.repo}/releases">
          <strong>${escapeHtml(project.name)}</strong>
          <span>${escapeHtml(facts)}</span>
        </a>`
    })
    .join('\n')

  const published = projects.filter((project) => versions[project.id]?.version).length
  const reachable = projects.filter((project) => live?.tools?.[project.id]?.reachable).length
  const liveLine = live
    ? fill(copy.liveLine, {
        reachable,
        total: projects.length,
        date: date(live.checked),
      })
    : ''
  const snapshot = date(new Date().toISOString().slice(0, 10))
  const canonical = `${site}${base}${prefix}changelog/`

  return `<!doctype html>
<html lang="${copy.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(copy.changelogTitle)} — Sokeri Labs</title>
    <meta name="description" content="${escapeHtml(copy.changelogTagline)}" />
    <meta name="theme-color" content="#F6F2EA" />
    <link rel="canonical" href="${canonical}" />
    ${hreflang}
    <link rel="icon" href="${base}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Sokeri Labs" />
    <meta property="og:locale" content="${copy.ogLocale}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="Sokeri Labs — ${escapeHtml(copy.changelogTitle)}" />
    <meta property="og:description" content="${escapeHtml(copy.changelogTagline)}" />
    <meta property="og:image" content="${site}${base}og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <a class="skip-link" href="#main">${escapeHtml(copy.skip)}</a>
    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${base}${prefix}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${base}${prefix}">${escapeHtml(copy.backHome)}</a>
        ${languageSwitch}
      </div>
    </header>

    <main class="tp" id="main">
      <p class="tp__eyebrow">${escapeHtml(copy.changelogEyebrow)}</p>
      <h1 class="tp__title">${escapeHtml(copy.changelogTitle)}</h1>
      <p class="tp__tagline">${escapeHtml(copy.changelogTagline)}</p>
      <p class="tp__platform">
        ${escapeHtml(
          fill(copy.snapshot, {
            date: snapshot,
            published,
            total: projects.length,
            live: liveLine,
          }),
        )}
      </p>

      <div class="tp__list">
${rows}
      </div>
    </main>

    <footer class="tp__foot">
      <p>${escapeHtml(copy.changelogFooter)}</p>
      <p style="margin-top: 12px">
        <a href="${base}${prefix}">${escapeHtml(copy.changelogFooterLinks)}</a> ·
        <a href="${base}${prefix}tools/">${escapeHtml(copy.indexTitle)}</a> ·
        <a href="${base}${legal}privacy.html">${escapeHtml(copy.privacy)}</a> ·
        <a href="${base}${legal}disclaimer.html">${escapeHtml(copy.disclaimer)}</a>
      </p>
    </footer>
  </body>
</html>
`
}
