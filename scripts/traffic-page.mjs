/**
 * The /traffic page: what our own counter recorded, laid out for one reader.
 *
 * It is generated at build time from public/traffic.json, which
 * scripts/fetch-stats.mjs writes before the build from the Worker's /stats
 * answer. A static page cannot query the database itself, so the snapshot is the
 * history and a small poll of the Worker's /live address is the present.
 *
 * The page is deliberately quiet: noindex and nofollow, no link from anywhere on
 * the site, and a line in robots.txt. It publishes aggregates only — the counter
 * keeps a random visitor id so "returning" can be counted, and nothing that
 * names a person.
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
  const endpoint = (traffic?.endpoint || analytics?.endpoint || '').replace(/\/+$/, '')
  const days = traffic?.daily ?? []
  const maxDay = Math.max(...days.map((day) => day.views), 1)
  const busiest = days.reduce((best, day) => (day.views > (best?.views ?? -1) ? day : best), null)
  const topPage = traffic?.paths?.[0] ?? null
  const topClick = traffic?.clicks?.[0] ?? null
  const topCountry = traffic?.countries?.[0] ?? null
  const visitorsToday = traffic?.visitors?.today ?? 0
  const returningToday = traffic?.visitors?.returning ?? 0
  const newToday = Math.max(visitorsToday - returningToday, 0)

  const dailyTable = days.length
    ? `      <table>
        <caption>Every day in the range. Bars are relative to the busiest day.</caption>
        <thead>
          <tr><th scope="col">Day</th><th scope="col" class="num">Views</th><th scope="col" class="num">Visitors</th><th scope="col" class="bar"><span class="visually-hidden">Share</span></th></tr>
        </thead>
        <tbody>
${days
  .map(
    (day) => `          <tr>
            <th scope="row">${date(day.day)}</th>
            <td class="num">${day.views}</td>
            <td class="num">${day.visitors ?? 0}</td>
            <td class="bar" aria-hidden="true"><span style="width: ${Math.round((day.views / maxDay) * 100)}%"></span></td>
          </tr>`,
  )
  .join('\n')}
        </tbody>
      </table>`
    : '<p class="empty">No days recorded in this range yet.</p>'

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

      .kpis,
      .now {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
        margin: 24px 0 8px;
      }

      .now {
        margin: 0 0 8px;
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
        font-variant-numeric: tabular-nums;
      }

      .kpi span {
        color: var(--muted);
        font-size: 0.875rem;
      }

      .kpi--live b {
        color: var(--teal);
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
  <body data-snapshot="${escapeHtml(traffic?.generated ?? '')}" data-endpoint="${escapeHtml(endpoint)}">
    <header>
      <a class="brand" href="../">Sokeri <span>Labs</span></a>
    </header>

    <main>
      <h1>Traffic</h1>
      <p class="lede">
        What this site's own counter recorded. It keeps page views and clicks, a country taken from the
        connection at the edge, and a random visitor id in a first-party cookie so a returning visitor can
        be counted. It keeps no IP address, no user agent string and no full referrer address.
      </p>
${
  connected
    ? `      <p class="meta">
        Snapshot ${time(traffic.generated)} · last ${traffic.range?.days ?? 28} days
        (${date(traffic.range?.start)} to ${date(traffic.range?.end)}) · rows older than
        ${traffic.retentionDays ?? 90} days are deleted
      </p>`
    : `      <p class="meta">
        The counter is not connected yet. Deploy the Worker in <code>analytics/</code>, put its address in
        <code>src/data/analytics.json</code>, and the next deploy writes this snapshot. Until then no script
        is loaded and nothing is sent.
      </p>`
}

      <h2>Right now</h2>
      <div class="now">
        <div class="kpi kpi--live"><b data-live="visitors">${traffic?.live?.visitors ?? 0}</b><span>visitors in the last 5 minutes</span></div>
        <div class="kpi"><b data-live="views">${traffic?.live?.views ?? 0}</b><span>views in the last 5 minutes</span></div>
        <div class="kpi"><b data-live="hour">${traffic?.thisHour ?? 0}</b><span>views this hour</span></div>
        <div class="kpi"><b data-live="today">${traffic?.today ?? 0}</b><span>views today (UTC)</span></div>
      </div>
      <p class="meta" data-live="stamp">${connected ? `Live figures last read at ${time(traffic.generated)}.` : 'Live figures appear when the counter answers.'}</p>
${hourBars}
      <p class="meta">
        The last 24 hours, oldest on the left. This page asks the counter for the last five minutes every
        30 seconds, and reloads when a newer snapshot is published.
      </p>

      <h2>Visitors</h2>
      <div class="kpis">
        <div class="kpi"><b>${visitorsToday}</b><span>visitors today</span></div>
        <div class="kpi"><b>${returningToday}</b><span>seen before today</span></div>
        <div class="kpi"><b>${newToday}</b><span>first visit today</span></div>
        <div class="kpi"><b>${traffic?.total ?? 0}</b><span>views in the range</span></div>
      </div>
      <p class="meta">
        A visitor is one random id from the first-party cookie. "Seen before today" means the counter had
        already recorded that browser on an earlier day, so it counts a device, not a person.
      </p>

      <h2>Totals</h2>
      <div class="kpis">
        <div class="kpi"><b>${days.length}</b><span>days recorded</span></div>
        <div class="kpi"><b>${busiest ? escapeHtml(String(busiest.views)) : 0}</b><span>busiest day${busiest ? ` (${date(busiest.day)})` : ''}</span></div>
        <div class="kpi"><b>${topPage ? escapeHtml(String(topPage.views)) : 0}</b><span>top page${topPage ? ` (${escapeHtml(topPage.name)})` : ''}</span></div>
        <div class="kpi"><b>${topClick ? escapeHtml(String(topClick.views)) : 0}</b><span>top click${topClick ? ` (${escapeHtml(topClick.name)})` : ''}</span></div>
      </div>

      <h2>Daily views</h2>
${dailyTable}

      <h2>Pages</h2>
${rowsTable('Every path that was read, most viewed first', traffic?.paths ?? [], 'No path has been read in this range yet.')}

      <h2>Clicks</h2>
${rowsTable('What was clicked, and where it went', traffic?.clicks ?? [], 'No click recorded yet.')}

      <h2>Countries</h2>
${rowsTable('Country, taken from the connection at the edge and stored without the address', traffic?.countries ?? [], 'No country recorded yet.')}

      <h2>Where visitors came from</h2>
${rowsTable('Referrers: the site or search that sent the visit', traffic?.referrers ?? [], 'No referrer recorded yet. A direct visit has none.')}

      <h2>Browsers</h2>
${rowsTable('Browser name, reduced from the request header before it is stored', traffic?.browsers ?? [], 'No browser recorded yet.')}

      <h2>Systems</h2>
${rowsTable('Operating system, reduced from the request header before it is stored', traffic?.systems ?? [], 'No system recorded yet.')}

      <h2>Languages</h2>
${rowsTable('Browser language', traffic?.languages ?? [], 'No language recorded yet.')}

      <h2>Screen widths</h2>
${rowsTable('Screen width in pixels, so a layout can be judged by real use', traffic?.widths ?? [], 'No screen width recorded yet.')}

      <div class="limits">
        <p>
          <strong>What this cannot tell you.</strong> There is no name, no e-mail and no reading here, and
          the counter never receives one. The visitor id is a random number in the cookie
          <code>sokeri-visitor</code>: it links the pages one browser read, and it says nothing about who was
          reading. An address is never stored — the
          country is read from the connection at the edge and the address is dropped.
        </p>
        <p>
          <strong>Reading the numbers.</strong> A view is one page load the counter accepted; a reload counts
          again. A link opened from a preview card has no referrer, so it appears as a direct visit. Bots are
          not filtered, so a little noise is normal.
        </p>
        <p>
          <strong>How fresh this is.</strong> "Right now" is the last five minutes, asked of the counter every
          30 seconds. The rest is the snapshot the deploy wrote, so a quiet hour can look older than it is.
        </p>
        <p>
          <strong>This page.</strong> It is not linked from the site, it asks search engines not to index it,
          and it is listed as disallowed in robots.txt. That keeps it quiet, not secret: anyone who guesses
          the address can read these numbers.
        </p>
      </div>
    </main>

    <footer>
      <p>
        Counter: ${escapeHtml(traffic?.provider ?? analytics?.provider ?? 'Sokeri Labs counter')}
        · <a href="../privacy.html">Privacy</a>
        · <a href="../">Back to the hub</a>
      </p>
    </footer>
    <script>
      // The page is static, so it asks the counter for the last five minutes and
      // watches for a newer snapshot. Nothing secret is involved: the counter
      // returns aggregates only.
      (function () {
        var body = document.body
        var stamp = body.getAttribute('data-snapshot') || ''
        var endpoint = body.getAttribute('data-endpoint') || ''
        var live = {
          visitors: document.querySelector('[data-live="visitors"]'),
          views: document.querySelector('[data-live="views"]'),
          hour: document.querySelector('[data-live="hour"]'),
          today: document.querySelector('[data-live="today"]'),
          stamp: document.querySelector('[data-live="stamp"]'),
        }

        function show(data) {
          if (!data) return
          if (live.visitors) live.visitors.textContent = data.visitors
          if (live.views) live.views.textContent = data.views
          if (live.hour) live.hour.textContent = data.thisHour
          if (live.today) live.today.textContent = data.today
          if (live.stamp) live.stamp.textContent = 'Live figures last read at ' + new Date(data.at).toUTCString() + '.'
        }

        function poll() {
          if (!endpoint) return
          fetch(endpoint + '/live', { cache: 'no-store' })
            .then(function (response) {
              return response.ok ? response.json() : null
            })
            .then(show)
            .catch(function () {})
        }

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

        poll()
        setInterval(poll, 30000)
        setInterval(check, 300000)
      })()
    </script>
  </body>
</html>
`
}
