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

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const date = (value) =>
  value
    ? new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null

export function changelogPage({ projects, versions, live, base, site, cssHref }) {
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
        updated ? `Last repository update ${updated}` : 'No update date published',
        entry.source ? `version from ${entry.source}` : null,
        liveEntry && !liveEntry.reachable ? `No answer on ${date(live.checked)}` : null,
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
    ? ` · ${reachable} of ${projects.length} answered a live check on ${date(live.checked)}`
    : ''
  const snapshot = date(new Date().toISOString().slice(0, 10))
  const canonical = `${site}${base}changelog/`

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Changelog — what each tool publishes · Sokeri Labs</title>
    <meta
      name="description"
      content="The version each of the ${projects.length} Sokeri tools publishes today, the date its repository last moved, and where that repository's own history lives."
    />
    <meta name="theme-color" content="#F6F2EA" />
    <link rel="canonical" href="${canonical}" />
    <link rel="icon" href="${base}icon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${cssHref}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Sokeri Labs" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="Sokeri Labs changelog" />
    <meta
      property="og:description"
      content="The published version of every Sokeri tool and the date its repository last moved."
    />
    <meta property="og:image" content="${site}${base}og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="tp">
      <div class="tp__top">
        <a class="brand" href="${base}">
          <span class="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="24" height="24">
              <path class="brand__ring" d="M32 8 L52.78 20 L52.78 44 L32 56 L11.22 44 L11.22 20 Z" />
              <circle class="brand__dot" cx="32" cy="32" r="6.5" />
            </svg>
          </span>
          <span class="brand__word">Sokeri</span>
          <span class="brand__badge">Labs</span>
        </a>
        <a class="tp__back" href="${base}">← Home</a>
      </div>
    </header>

    <main class="tp" id="main">
      <p class="tp__eyebrow">The published record</p>
      <h1 class="tp__title">Changelog</h1>
      <p class="tp__tagline">What each repository publishes, not a promise of what comes next.</p>
      <p class="tp__platform">
        Snapshot ${snapshot} · ${published} of ${projects.length} tools publish a version${liveLine}
      </p>

      <div class="tp__list">
${rows}
      </div>
    </main>

    <footer class="tp__foot">
      <p>
        Every row is the version the tool's repository publishes in its <code>status.json</code> or
        <code>package.json</code>, and the date GitHub reports for its last push. A commit newer than the
        snapshot may exist, so each repository's releases and history remain the authoritative record —
        open a row, or the <a href="https://github.com/ErdalBirinci">owner's repositories</a>. Planned work
        lives in that repository's issues; this page lists only what is published, and no date on it is a
        promise.
      </p>
      <p style="margin-top: 12px">
        <a href="${base}">← Back to the hub</a> ·
        <a href="${base}tools/">Every tool</a> ·
        <a href="${base}privacy.html">Privacy</a> ·
        <a href="${base}disclaimer.html">Disclaimer</a>
      </p>
    </footer>
  </body>
</html>
`
}
