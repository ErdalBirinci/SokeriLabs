/**
 * The site's own counter.
 *
 * A static page cannot count anything by itself, so this Worker is the one
 * endpoint the site talks to. It receives two kinds of event — a page view and a
 * click — and answers the dashboard with aggregates.
 *
 * What it deliberately does not keep:
 *
 *   - no IP address. The country comes from Cloudflare's edge
 *     (`request.cf.country`) and the address itself is never written down;
 *   - no user agent string. The browser and the system are reduced to a short
 *     name here, before the row is stored;
 *   - no full referrer URL. Only the host that sent the visit is kept.
 *
 * What it does keep is a random visitor id from the first-party cookie
 * `sokeri-visitor`, so "returning" can be counted. That id is a pseudonym, not a
 * person: it carries no name, no address and no reading. Rows older than the
 * retention window are deleted by the scheduled handler.
 *
 * Deploy: see analytics/README.md. Nothing here runs until the site's
 * `src/data/analytics.json` names this Worker's address.
 */

const RETENTION_DAYS = 90
const MAX_BODY = 2048
const ALLOWED = [
  'https://erdalbirinci.github.io',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4198',
]

// Only an origin that is allowed gets an allow-origin header. A foreign site gets
// `vary` alone, so a refusal cannot look like permission.
const cors = (origin) =>
  ALLOWED.includes(origin)
    ? {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '86400',
        vary: 'origin',
      }
    : { vary: 'origin' }

const json = (body, status = 200, origin = '') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors(origin) },
  })

/** A short browser name, from the user agent the request already carries. */
function browserOf(ua) {
  if (/Edg\//.test(ua)) return 'Edge'
  if (/OPR\/|Opera/.test(ua)) return 'Opera'
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet'
  if (/Firefox\/|FxiOS/.test(ua)) return 'Firefox'
  if (/CriOS|Chrome\//.test(ua)) return 'Chrome'
  if (/Safari\//.test(ua)) return 'Safari'
  return 'Other'
}

/** A short system name. A phone is named as a phone, not as its kernel. */
function systemOf(ua) {
  if (/iPhone|iPod/.test(ua)) return 'iOS'
  if (/iPad/.test(ua)) return 'iPadOS'
  if (/Android/.test(ua)) return 'Android'
  if (/Windows/.test(ua)) return 'Windows'
  if (/Mac OS X|Macintosh/.test(ua)) return 'macOS'
  if (/CrOS/.test(ua)) return 'ChromeOS'
  if (/Linux/.test(ua)) return 'Linux'
  return 'Other'
}

/** Only the host of a referrer, and only when it is not this site. */
function referrerOf(value, origin) {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.host === new URL(origin).host) return null
    return url.host.replace(/^www\./, '')
  } catch {
    return null
  }
}

const text = (value, limit) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, limit) : null

const day = (ms) => new Date(ms).toISOString().slice(0, 10)

/**
 * The numbers the dashboard asks for, in one statement: the last five minutes,
 * this hour and today. `/stats` and `/live` both read them here, so the page and
 * its poll cannot disagree.
 */
async function recent(env, now) {
  const row = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN ts >= ? THEN 1 ELSE 0 END) AS views,
       COUNT(DISTINCT CASE WHEN ts >= ? THEN visitor END) AS visitors,
       SUM(CASE WHEN ts >= ? THEN 1 ELSE 0 END) AS thisHour,
       SUM(CASE WHEN day = ? THEN 1 ELSE 0 END) AS today
     FROM events WHERE kind = 'view'`,
  )
    .bind(now - 300_000, now - 300_000, Math.floor(now / 3_600_000) * 3_600_000, day(now))
    .first()

  return {
    views: row?.views ?? 0,
    visitors: row?.visitors ?? 0,
    thisHour: row?.thisHour ?? 0,
    today: row?.today ?? 0,
  }
}

async function collect(request, env) {
  const origin = request.headers.get('origin') ?? ''
  if (!ALLOWED.includes(origin)) return json({ ok: false }, 403, origin)

  const declared = Number(request.headers.get('content-length') ?? '')
  if (Number.isFinite(declared) && declared > MAX_BODY) return json({ ok: false }, 413, origin)

  const body = await request.text()
  if (body.length > MAX_BODY) return json({ ok: false }, 413, origin)

  let event
  try {
    event = JSON.parse(body)
  } catch {
    return json({ ok: false }, 400, origin)
  }

  const kind = event.kind === 'click' ? 'click' : 'view'
  const path = text(event.path, 200)
  if (!path) return json({ ok: false }, 400, origin)

  const now = Date.now()
  const ua = request.headers.get('user-agent') ?? ''
  const visitor = text(event.visitor, 40)

  await env.DB.prepare(
    `INSERT INTO events (ts, day, kind, path, lang, referrer, country, browser, os, width, visitor, event, target)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      now,
      day(now),
      kind,
      path,
      text(event.lang, 8),
      referrerOf(event.referrer, origin),
      request.cf?.country ?? 'XX',
      browserOf(ua),
      systemOf(ua),
      Number.isFinite(event.width) ? Math.round(event.width) : null,
      visitor,
      text(event.event, 40),
      text(event.target, 200),
    )
    .run()

  return json({ ok: true }, 202, origin)
}

/** One grouped list, largest first: the shape every table on the page needs. */
async function rows(env, sql, ...bind) {
  const { results } = await env.DB.prepare(sql).bind(...bind).all()
  return (results ?? []).map((row) => ({ name: row.name ?? 'unknown', views: row.views ?? 0 }))
}

async function stats(request, env) {
  const origin = request.headers.get('origin') ?? ''
  const url = new URL(request.url)
  const days = Math.min(Math.max(Number(url.searchParams.get('days')) || 28, 1), 90)
  const now = Date.now()
  const since = now - days * 86_400_000
  const today = day(now)
  const views = "kind = 'view'"

  const one = async (sql, ...bind) => {
    const row = await env.DB.prepare(sql).bind(...bind).first()
    return row ?? {}
  }

  const numbers = await recent(env, now)

  const [total, unique, returning, daily, hours, paths, clicks, countries, referrers, browsers, systems, languages, widths] =
    await Promise.all([
      one(`SELECT COUNT(*) AS n FROM events WHERE ${views} AND ts >= ?`, since),
      one(`SELECT COUNT(DISTINCT visitor) AS n FROM events WHERE ${views} AND day = ?`, today),
      // "Returning" is answered from the rows, not from the browser: a visitor
      // is returning when the counter saw that id before today. The cookie's own
      // answer is per page, so a first visitor who reads three pages would count
      // as returning on pages two and three.
      one(
        `SELECT COUNT(DISTINCT e.visitor) AS n FROM events e
         WHERE e.kind = 'view' AND e.day = ? AND e.visitor IS NOT NULL
           AND EXISTS (SELECT 1 FROM events p WHERE p.visitor = e.visitor AND p.ts < ?)`,
        today,
        new Date(`${today}T00:00:00Z`).getTime(),
      ),
      env.DB.prepare(
        `SELECT day AS name, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
         FROM events WHERE ${views} AND day >= ? GROUP BY day ORDER BY day`,
      )
        .bind(day(since))
        .all(),
      env.DB.prepare(
        `SELECT strftime('%Y-%m-%dT%H:00:00Z', ts / 1000, 'unixepoch') AS at, COUNT(*) AS views
         FROM events WHERE ${views} AND ts >= ? GROUP BY at ORDER BY at`,
      )
        .bind(now - 24 * 3_600_000)
        .all(),
      rows(env, `SELECT path AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY path ORDER BY views DESC LIMIT 25`, since),
      rows(
        env,
        `SELECT (COALESCE(event, 'click') || ' · ' || COALESCE(target, '—')) AS name, COUNT(*) AS views
         FROM events WHERE kind = 'click' AND ts >= ? GROUP BY event, target ORDER BY views DESC LIMIT 25`,
        since,
      ),
      rows(env, `SELECT COALESCE(country, 'XX') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY country ORDER BY views DESC LIMIT 25`, since),
      rows(env, `SELECT COALESCE(referrer, 'direct') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY referrer ORDER BY views DESC LIMIT 25`, since),
      rows(env, `SELECT COALESCE(browser, 'Other') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY browser ORDER BY views DESC LIMIT 15`, since),
      rows(env, `SELECT COALESCE(os, 'Other') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY os ORDER BY views DESC LIMIT 15`, since),
      rows(env, `SELECT COALESCE(lang, 'unknown') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY lang ORDER BY views DESC LIMIT 15`, since),
      rows(env, `SELECT COALESCE(CAST(width AS TEXT), 'unknown') AS name, COUNT(*) AS views FROM events WHERE ${views} AND ts >= ? GROUP BY width ORDER BY views DESC LIMIT 15`, since),
    ])

  return json(
    {
      generated: new Date(now).toISOString(),
      range: { days, start: new Date(since).toISOString(), end: new Date(now).toISOString() },
      total: total.n ?? 0,
      today: numbers.today,
      thisHour: numbers.thisHour,
      live: { views: numbers.views, visitors: numbers.visitors },
      visitors: { today: unique.n ?? 0, returning: returning.n ?? 0 },
      daily: (daily.results ?? []).map((row) => ({ day: row.name, views: row.views, visitors: row.visitors })),
      hours: (hours.results ?? []).map((row) => ({ at: row.at, views: row.views })),
      paths,
      clicks,
      countries,
      referrers,
      browsers,
      systems,
      languages,
      widths,
    },
    200,
    origin,
  )
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') ?? ''
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
    if (url.pathname === '/collect' && request.method === 'POST') return collect(request, env)
    if (url.pathname === '/stats') return stats(request, env)
    if (url.pathname === '/live') {
      const now = Date.now()
      return json({ at: new Date(now).toISOString(), ...(await recent(env, now)) }, 200, origin)
    }
    return json({ ok: false, error: 'not found' }, 404, origin)
  },

  /** Rows older than the retention window are deleted, not archived. */
  async scheduled(event, env) {
    const cutoff = Date.now() - RETENTION_DAYS * 86_400_000
    await env.DB.prepare('DELETE FROM events WHERE ts < ?').bind(cutoff).run()
  },
}
