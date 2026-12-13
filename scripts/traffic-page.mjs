/**
 * The /traffic page: the numbers GoatCounter holds, laid out for one reader.
 *
 * It is generated at build time from public/traffic.json, which
 * scripts/fetch-traffic.mjs writes before the build. A static page cannot call
 * the API, because the token that reads it must stay out of the browser.
 *
 * The page is deliberately quiet: noindex and nofollow, no link from anywhere on
 * the site, and a line in robots.txt. It publishes aggregate counts only — the
 * counter never records a person, so there is nothing more detailed to show.
 */

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const date = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'never'

const time = (value) =>
  value
    ? new Date(value).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      }) + ' UTC'
    : 'never'

/** A table of {name, views} rows, with a bar behind the number. */
function rowsTable(caption, rows, emptyText) {
  if (!rows.length) return `<p class="empty">${escapeHtml(emptyText)}</p>`
  const max = Math.max(...rows.map((row) => row.views), 1)
  const body = rows
    .map(
      (row) => `          <tr>
            <th scope="row">${escapeHtml(row.name)}</th>
            <td class="num">${row.views}</td>
            <td class="bar" aria-hidden="true"><span style="width: ${Math.round((row.views / max) * 100)}%"></span></td>
          </tr>`,
    )
    .join('\n')
  return `      <table>
        <caption>${escapeHtml(caption)}</caption>
        <thead>
          <tr><th scope="col">Name</th><th scope="col" class="num">Views</th><th scope="col" class="bar"><span class="visually-hidden">Share</span></th></tr>
        </thead>
        <tbody>
${body}
        </tbody>
      </table>`
}

export function trafficPage({ traffic, analytics }) {
  const connected = Boolean(traffic?.generated)
  const days = traffic?.daily ?? []
  const maxDay = Math.max(...days.map((day) => day.views), 1)
  const busiest = days.reduce((best, day) => (day.views > (best?.views ?? -1) ? day : best), null)
  const topPage = traffic?.paths?.[0] ?? null

  const dailyTable = days.length
    ? `      <table>
        <caption>Every day in the range. Bars are relative to the busiest day.</caption>
        <thead>
          <tr><th scope="col">Day</th><th scope="col" class="num">Views</th><th scope="col" class="bar"><span class="visually-hidden">Share</span></th></tr>
        </thead>
        <tbody>
${days
  .map(
    (day) => `          <tr>
            <th scope="row">${date(day.day)}</th>
            <td class="num">${day.views}</td>
            <td class="bar" aria-hidden="true"><span style="width: ${Math.round((day.views / maxDay) * 100)}%"></span></td>
          </tr>`,
  )
  .join('\n')}
        </tbody>
      </table>`
    : '<p class="empty">No days recorded in this range yet.</p>'

  const paths = (traffic?.paths ?? []).map((row) => ({
    name: row.path,
    views: row.views,
  }))

  // The last 24 hours, oldest on the left. The bars are relative to the busiest
  // hour, so a quiet night still shows its shape.
  const hours = traffic?.hours ?? []
  const maxHour = Math.max(...hours.map((hour) => hour.views), 1)
  const hourBars = hours.length
    ? `      <div class="hours" aria-hidden="true">
${hours
  .map((hour) => `        <span style="height: ${Math.max(Math.round((hour.views / maxHour) * 100), 2)}%" title="${hour.at.slice(11, 13)}:00 UTC: ${hour.views}"></span>`)
  .join('\n')}
      </div>
      <p class="hours-labels"><span>${hours[0] ? `${hours[0].at.slice(11, 13)}:00` : ''} UTC</span><span>${hours.length ? `${hours[hours.length - 1].at.slice(11, 13)}:00` : ''} UTC (now)</span></p>`
    : '<p class="empty">No hours recorded yet.</p>'

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Traffic — Sokeri Labs</title>
    <meta name="description" content="Private traffic dashboard for this site." />
    <meta name="robots" content="noindex, nofollow, noarchive" />
    <meta name="referrer" content="no-referrer" />
    <meta name="theme-color" content="#F7F6F2" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#131110" media="(prefers-color-scheme: dark)" />
    <meta name="color-scheme" content="light dark" />
    <link rel="icon" href="../icon.svg" type="image/svg+xml" />
    <style>
      :root {
        --bg: #f7f6f2;
        --surface: #ffffff;
        --ink: #0c0e14;
        --muted: #5b6372;
        --line: rgba(12, 14, 20, 0.12);
        --teal: #0b7f6b;
        --sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #131110;
          --surface: #1b1917;
          --ink: #f2efe9;
          --muted: #a8a29a;
          --line: rgba(242, 239, 233, 0.16);
          --teal: #4fd1b5;
        }
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: var(--sans);
        line-height: 1.6;
      }

      main,
      header,
      footer {
        max-width: 860px;
        margin: 0 auto;
        padding: 0 24px;
      }

      header {
        padding-top: 32px;
        padding-bottom: 8px;
      }

      .brand {
        color: var(--ink);
        text-decoration: none;
        font-weight: 650;
        letter-spacing: 0.01em;
      }

      .brand span {
        color: var(--muted);
        font-weight: 500;
      }

      h1 {
        font-size: clamp(2rem, 5vw, 2.8rem);
        line-height: 1.1;
        letter-spacing: -0.02em;
        margin: 24px 0 8px;
      }

      .lede {
        color: var(--muted);
        font-size: 1.0625rem;
        max-width: 62ch;
        margin: 0 0 16px;
      }

      .meta {
        color: var(--muted);
        font-size: 0.9375rem;
        margin: 0 0 8px;
      }

      .meta a {
        color: var(--teal);
      }

      h2 {
        font-size: 1.125rem;
        letter-spacing: -0.01em;
        margin: 40px 0 12px;
      }

      .kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
        margin: 24px 0 8px;
      }

      .kpi {
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 16px 18px;
      }

      .kpi b {
        display: block;
        font-size: 1.75rem;
        line-height: 1.2;
        letter-spacing: -0.02em;
      }

      .kpi span {
        color: var(--muted);
        font-size: 0.875rem;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        margin: 0 0 8px;
        font-size: 0.9375rem;
      }

      caption {
        text-align: left;
        color: var(--muted);
        font-size: 0.875rem;
        padding-bottom: 8px;
      }

      th,
      td {
        text-align: left;
        padding: 8px 8px 8px 0;
        border-bottom: 1px solid var(--line);
        vertical-align: middle;
        font-weight: 400;
      }

      thead th {
        color: var(--muted);
        font-size: 0.8125rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }

      tbody th {
        font-weight: 500;
        word-break: break-word;
      }

      .num {
        text-align: right;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        padding-right: 12px;
      }

      .bar {
        width: 40%;
      }

      .bar span {
        display: block;
        height: 8px;
        border-radius: 999px;
        background: var(--teal);
        opacity: 0.75;
        min-width: 2px;
      }

      .empty {
        color: var(--muted);
        font-style: italic;
        margin: 0 0 8px;
      }

      .limits {
        border-top: 1px solid var(--line);
        margin-top: 40px;
        padding-top: 16px;
        color: var(--muted);
        font-size: 0.9375rem;
      }

      .limits strong {
        color: var(--ink);
      }

      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }

      footer {
        padding-top: 24px;
        padding-bottom: 48px;
        color: var(--muted);
        font-size: 0.875rem;
      }

      footer a {
        color: var(--teal);
      }

      .now {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
        margin: 0 0 8px;
      }

      .hours {
        display: flex;
        align-items: flex-end;
        gap: 3px;
        height: 72px;
        margin: 12px 0 4px;
      }

      .hours span {
        flex: 1;
        background: var(--teal);
        border-radius: 3px 3px 0 0;
        min-height: 2px;
        opacity: 0.7;
      }

      .hours-labels {
        display: flex;
        justify-content: space-between;
        color: var(--muted);
        font-size: 0.8125rem;
        margin: 0 0 8px;
      }
    </style>
  </head>
  <body data-snapshot="${escapeHtml(traffic?.generated ?? '')}">
    <header>
      <a class="brand" href="../">Sokeri <span>Labs</span></a>
    </header>

    <main>
      <h1>Traffic</h1>
      <p class="lede">
        What the counter recorded for this site. GoatCounter counts page views without cookies and
        without identifiers, so these are aggregate numbers: pages, referrers, browsers, systems,
        countries, languages and screen widths, never a person.
      </p>
${
  connected
    ? `      <p class="meta">
        Snapshot ${time(traffic.generated)} · last ${traffic.range?.days ?? 28} days
        (${date(traffic.range?.start)} to ${date(traffic.range?.end)}) · collected by
        <a href="${escapeHtml(traffic.dashboard)}" target="_blank" rel="noreferrer">GoatCounter</a>
      </p>
      <p class="meta">The freshest figures: <a href="${escapeHtml(traffic.dashboard)}" target="_blank" rel="noreferrer">open the GoatCounter dashboard</a>.</p>`
    : `      <p class="meta">
        The counter is not connected yet. Once the site code and the API token are in place, the next
        deploy writes this snapshot. The dashboard link appears here after the first snapshot, so this
        page never points at an address that does not answer.
      </p>`
}

      <h2>Right now</h2>
      <div class="now">
        <div class="kpi"><b>${traffic?.today ?? 0}</b><span>views today (UTC)</span></div>
        <div class="kpi"><b>${traffic?.thisHour ?? 0}</b><span>views this hour</span></div>
      </div>
${hourBars}
      <p class="meta">
        The last 24 hours, oldest on the left. This page looks for a newer snapshot every five minutes and
        reloads when one is published; the deploy refreshes the snapshot every hour.
      </p>

      <h2>Totals</h2>
      <div class="kpis">
        <div class="kpi"><b>${traffic?.total ?? 0}</b><span>page views</span></div>
        <div class="kpi"><b>${days.length}</b><span>days recorded</span></div>
        <div class="kpi"><b>${busiest ? escapeHtml(String(busiest.views)) : 0}</b><span>busiest day${busiest ? ` (${date(busiest.day)})` : ''}</span></div>
        <div class="kpi"><b>${topPage ? escapeHtml(String(topPage.views)) : 0}</b><span>top page${topPage ? ` (${escapeHtml(topPage.path)})` : ''}</span></div>
      </div>

      <h2>Daily views</h2>
${dailyTable}

      <h2>Pages</h2>
${rowsTable('Every path that was read, most viewed first', paths, 'No path has been read in this range yet.')}

      <h2>Where visitors came from</h2>
${rowsTable('Referrers: the site or search that sent the visit', traffic?.referrers ?? [], 'No referrer recorded yet. A direct visit has none.')}

      <h2>Browsers</h2>
${rowsTable('Browser name and version, from the request header', traffic?.browsers ?? [], 'No browser recorded yet.')}

      <h2>Systems</h2>
${rowsTable('Operating system, from the request header', traffic?.systems ?? [], 'No system recorded yet.')}

      <h2>Countries</h2>
${rowsTable('Country, derived from the IP address and then discarded', traffic?.locations ?? [], 'No country recorded yet.')}

      <h2>Languages</h2>
${rowsTable('Browser language', traffic?.languages ?? [], 'No language recorded yet.')}

      <h2>Screen widths</h2>
${rowsTable('Screen width in pixels, so a layout can be judged by real use', traffic?.sizes ?? [], 'No screen width recorded yet.')}

      <div class="limits">
        <p>
          <strong>What this cannot tell you.</strong> There is no per-visitor view here, and none can be
          built from this data: GoatCounter stores a separate table per day for pages, browsers, systems,
          countries and screen widths, with no key that links one row to another. It keeps no IP address
          and no user agent, counts a visitor with a hash held in memory for at most eight hours, and sets
          no cookie. A visitor who sends Do Not Track is not counted at all.
        </p>
        <p>
          <strong>Reading the numbers.</strong> A view is one page load the counter accepted; a reload
          counts again. A link opened from a preview card has no referrer, so it appears as a direct
          visit. Bots are filtered, but a little noise is normal.
        </p>
        <p>
          <strong>How fresh this is.</strong> GoatCounter stores counts, not sessions, so there is no
          "3 people on the site" number to show: nobody is followed while they read. "Right now" comes
          from the newest snapshot, which the deploy refreshes every hour, and the 24 bars are whole UTC
          hours. For the freshest figures, open the GoatCounter dashboard, which reads the store directly.
        </p>
        <p>
          <strong>This page.</strong> It is not linked from the site, it asks search engines not to index
          it, and it is listed as disallowed in robots.txt. That keeps it quiet, not secret: anyone who
          guesses the address can read these numbers.
        </p>
      </div>
    </main>

    <footer>
      <p>
        Source: ${
          connected
            ? `<a href="${escapeHtml(traffic.dashboard)}" target="_blank" rel="noreferrer">${escapeHtml(traffic.provider)}</a>`
            : escapeHtml(traffic?.provider ?? analytics.provider)
        }
        · <a href="../privacy.html">Privacy</a>
        · <a href="../">Back to the hub</a>
      </p>
    </footer>
    <script>
      // The page is static, so it watches for a newer snapshot instead of asking
      // the API: the token that reads the API stays out of the browser. The
      // deploy rewrites traffic.json every hour; a reload picks it up.
      (function () {
        var stamp = document.body.getAttribute('data-snapshot') || ''
        function check() {
          fetch('../traffic.json?check=' + Date.now(), { cache: 'no-store' })
            .then(function (response) {
              return response.ok ? response.json() : null
            })
            .then(function (next) {
              if (next && next.generated && next.generated !== stamp) location.reload()
            })
            .catch(function () {})
        }
        setInterval(check, 300000)
      })()
    </script>
  </body>
</html>
`
}
