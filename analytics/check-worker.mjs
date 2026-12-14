#!/usr/bin/env node
/**
 * The Worker and its schema, run once against a local D1.
 *
 * A deployed Worker answers a browser, a dashboard and a cron run, and none of
 * that can be checked from the site's build. This script starts the real
 * `worker.js` inside Miniflare — Cloudflare's own runtime, so the same workerd
 * and the same D1 SQLite — applies `schema.sql` to a database in a temporary
 * folder, and then calls /collect, /stats, /live and the scheduled handler.
 *
 * It fails on the first broken promise instead of trusting the code: a column
 * that does not exist, a `?` in the wrong order and a grouping that SQLite
 * refuses all show up here, before a deploy.
 *
 * Run: npm run check:worker
 */
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Miniflare, Log, LogLevel } from 'miniflare'
import worker from './worker.js'

const here = (name) => fileURLToPath(new URL(name, import.meta.url))
const SITE = 'https://erdalbirinci.github.io'
const COUNTER = 'https://counter.test'
const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const failures = []
function check(label, ok, detail = '') {
  if (ok) {
    console.log(`  ok   ${label}`)
    return true
  }
  failures.push(`${label}${detail ? ` — ${detail}` : ''}`)
  console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ''}`)
  return false
}

const day = (ms) => new Date(ms).toISOString().slice(0, 10)

/** Each statement on its own, without the comment lines the file uses. */
async function statements(file) {
  const sql = await readFile(here(file), 'utf8')
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
}

const folder = await mkdtemp(join(tmpdir(), 'sokeri-counter-'))
const db = join(folder, 'counter.sqlite')

const mf = new Miniflare({
  modules: true,
  scriptPath: here('./worker.js'),
  compatibilityDate: '2026-12-01',
  d1Databases: { DB: 'sokeri-counter' },
  d1Persist: folder,
  log: new Log(LogLevel.ERROR),
})

let exitCode = 0
try {
  const database = await mf.getD1Database('DB')
  // `exec()` splits its input on newlines, so a multi-line CREATE TABLE needs the
  // statements split here, one statement per prepared query, the way
  // `wrangler d1 execute --file` does it.
  await database.batch((await statements('./schema.sql')).map((sql) => database.prepare(sql)))
  const table = await database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'events'")
    .first()
  check('schema.sql creates the events table', table?.name === 'events', `got ${JSON.stringify(table)}`)

  const send = (body, init = {}) =>
    mf.dispatchFetch(`${COUNTER}/collect`, {
      method: 'POST',
      headers: { origin: SITE, 'content-type': 'application/json', 'user-agent': UA_CHROME, ...(init.headers ?? {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
      cf: { country: 'FI' },
      ...init,
    })

  const view = await send({
    kind: 'view',
    path: '/SokeriLabs/',
    lang: 'en',
    referrer: 'https://www.google.com/search?q=sokeri',
    width: 1280,
    visitor: 'visitor-one',
  })
  check('/collect answers a page view with 202', view.status === 202, `got ${view.status}`)

  const click = await send({
    kind: 'click',
    path: '/SokeriLabs/',
    lang: 'en',
    width: 1280,
    visitor: 'visitor-one',
    event: 'tool',
    target: '/SokeriLabs/tools/sokerijet/',
  })
  check('/collect answers a click with 202', click.status === 202, `got ${click.status}`)

  const returningView = await send({
    kind: 'view',
    path: '/SokeriLabs/tr/',
    lang: 'tr',
    width: 390,
    visitor: 'visitor-two',
  })
  check('/collect answers a returning visitor with 202', returningView.status === 202, `got ${returningView.status}`)

  const stored = await database.prepare('SELECT * FROM events WHERE kind = ? ORDER BY id LIMIT 1').bind('view').first()
  check('the row keeps the path, the language and a rounded width', stored?.path === '/SokeriLabs/' && stored?.lang === 'en' && stored?.width === 1280, JSON.stringify(stored))
  check('the row keeps only the referrer host', stored?.referrer === 'google.com', `got ${stored?.referrer}`)
  check('the row keeps the country from the edge', stored?.country === 'FI', `got ${stored?.country}`)
  check('the row keeps a short browser and system name', stored?.browser === 'Chrome' && stored?.os === 'Windows', `${stored?.browser} / ${stored?.os}`)
  check('the row keeps no user agent string', !JSON.stringify(stored ?? {}).includes('Mozilla'), 'a user agent reached the row')

  const clickRow = await database.prepare("SELECT * FROM events WHERE kind = 'click'").first()
  check('the click row keeps the kind of link and its target', clickRow?.event === 'tool' && clickRow?.target === '/SokeriLabs/tools/sokerijet/', JSON.stringify(clickRow))

  // A visit from forty days ago, for the same visitor: that is what makes
  // "returning" answerable from the rows instead of from the cookie.
  const history = Date.now() - 40 * 86_400_000
  await database
    .prepare("INSERT INTO events (ts, day, kind, path, visitor) VALUES (?, ?, 'view', '/SokeriLabs/old/', 'visitor-one')")
    .bind(history, day(history))
    .run()

  const foreign = await send({ kind: 'view', path: '/x' }, { headers: { origin: 'https://example.com' } })
  check('a foreign origin is refused', foreign.status === 403, `got ${foreign.status}`)
  check('a refusal carries no allow-origin header', !foreign.headers.get('access-control-allow-origin'), String(foreign.headers.get('access-control-allow-origin')))
  check('a body over 2048 bytes is refused', (await send({ kind: 'view', path: '/x', pad: 'x'.repeat(2100) })).status === 413)
  check('broken JSON is refused', (await send('{oops')).status === 400)
  check('a view without a path is refused', (await send({ kind: 'view' })).status === 400)
  check('GET /collect is a 404', (await mf.dispatchFetch(`${COUNTER}/collect`)).status === 404)

  const preflight = await mf.dispatchFetch(`${COUNTER}/collect`, { method: 'OPTIONS', headers: { origin: SITE } })
  check('a preflight answers 204 with the site in allow-origin', preflight.status === 204 && preflight.headers.get('access-control-allow-origin') === SITE, `${preflight.status} ${preflight.headers.get('access-control-allow-origin')}`)

  const statsResponse = await mf.dispatchFetch(`${COUNTER}/stats?days=7`, { headers: { origin: SITE } })
  const stats = await statsResponse.json()
  check('/stats answers JSON', statsResponse.status === 200 && statsResponse.headers.get('content-type')?.includes('application/json'), `${statsResponse.status}`)
  // Two page views were sent, and the click is a row of its own: it is counted in
  // the click table and never in the total.
  check('/stats counts the two page views and keeps clicks out of the total', stats.total === 2, `total ${stats.total}`)
  check('/stats reports today and this hour', stats.today === 2 && stats.thisHour === 2, `${stats.today} / ${stats.thisHour}`)
  check('/stats reports the last five minutes', stats.live?.views === 2 && stats.live?.visitors === 2, JSON.stringify(stats.live))
  check(
    '/stats counts visitors today and those seen before today',
    stats.visitors?.today === 2 && stats.visitors?.returning === 1,
    JSON.stringify(stats.visitors),
  )
  check('/stats keeps the asked-for range and its start', stats.range?.days === 7 && typeof stats.range?.start === 'string', JSON.stringify(stats.range))
  check(
    '/stats groups the paths',
    stats.paths?.length === 2 && stats.paths.every((row) => row.views === 1),
    JSON.stringify(stats.paths),
  )
  check('/stats groups the clicks with their kind and target', stats.clicks?.[0]?.name === 'tool · /SokeriLabs/tools/sokerijet/' && stats.clicks?.[0]?.views === 1, JSON.stringify(stats.clicks))
  check('/stats groups the country, the browser and the system', stats.countries?.[0]?.name === 'FI' && stats.browsers?.[0]?.name === 'Chrome' && stats.systems?.[0]?.name === 'Windows', `${stats.countries?.[0]?.name} / ${stats.browsers?.[0]?.name} / ${stats.systems?.[0]?.name}`)
  check('/stats names an empty referrer as direct', stats.referrers?.some((row) => row.name === 'direct'), JSON.stringify(stats.referrers))
  check('/stats groups the language and the width', stats.languages?.some((row) => row.name === 'en') && stats.widths?.some((row) => row.name === '1280'), JSON.stringify(stats.widths))
  check(
    '/stats draws one day for today, with its visitors',
    stats.daily?.length === 1 && stats.daily[0].day === day(Date.now()) && stats.daily[0].visitors === 2,
    JSON.stringify(stats.daily),
  )
  check('/stats draws the hours as ISO hours', /^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(stats.hours?.[0]?.at ?? ''), JSON.stringify(stats.hours?.[0]))

  const wide = await (await mf.dispatchFetch(`${COUNTER}/stats?days=500`)).json()
  check('/stats clamps the range to 90 days', wide.range?.days === 90, `got ${wide.range?.days}`)

  const liveResponse = await mf.dispatchFetch(`${COUNTER}/live`, { headers: { origin: SITE } })
  const live = await liveResponse.json()
  check(
    '/live answers the last five minutes, this hour and today',
    liveResponse.status === 200 && live.views === 2 && live.visitors === 2 && live.thisHour === 2 && live.today === 2,
    JSON.stringify(live),
  )
  check('/live carries the time it was read', typeof live.at === 'string' && !Number.isNaN(Date.parse(live.at)), String(live.at))
  // The page shows these numbers from the snapshot, then replaces them with the
  // poll. A field the poll does not carry would be shown as "undefined".
  check(
    '/live and /stats agree on the four numbers the page shows',
    live.views === stats.live.views &&
      live.visitors === stats.live.visitors &&
      live.thisHour === stats.thisHour &&
      live.today === stats.today,
    `${JSON.stringify(live)} against ${JSON.stringify({ live: stats.live, thisHour: stats.thisHour, today: stats.today })}`,
  )

  // Retention: a row from the edge of the window stays, an old one goes.
  const now = Date.now()
  await database
    .prepare("INSERT INTO events (ts, day, kind, path) VALUES (?, ?, 'view', '/old/')")
    .bind(now - 91 * 86_400_000, day(now - 91 * 86_400_000))
    .run()
  await worker.scheduled({ scheduledTime: now }, { DB: database })
  const old = await database.prepare("SELECT COUNT(*) AS n FROM events WHERE path = '/old/'").first()
  const kept = await database.prepare('SELECT COUNT(*) AS n FROM events').first()
  check('the scheduled run deletes a row past 90 days', old?.n === 0, `left ${old?.n}`)
  check('the scheduled run keeps the rows inside the window', kept?.n === 4, `left ${kept?.n}`)

  // The shape a browser sends: a beacon carries credentials, so a JSON content
  // type would need a preflight it cannot pass. The tracker sends plain text.
  const beacon = await mf.dispatchFetch(`${COUNTER}/collect`, {
    method: 'POST',
    headers: { origin: SITE, 'content-type': 'text/plain;charset=UTF-8', 'user-agent': UA_CHROME },
    body: JSON.stringify({ kind: 'view', path: '/beacon/', lang: 'en', width: 390, visitor: 'visitor-three', returning: 0 }),
  })
  const beaconRow = await database.prepare("SELECT path FROM events WHERE path = '/beacon/'").first()
  check('a plain-text beacon is stored, as a browser sends it', beacon.status === 202 && beaconRow?.path === '/beacon/', `${beacon.status}`)

  const unknown = await mf.dispatchFetch(`${COUNTER}/nope`)
  check('an unknown address is a 404', unknown.status === 404, `got ${unknown.status}`)
} catch (error) {
  failures.push(error?.stack ?? String(error))
  console.log(`  FAIL the run stopped: ${error?.message ?? error}`)
} finally {
  await mf.dispose()
  await rm(folder, { recursive: true, force: true }).catch(() => {})
}

if (failures.length) {
  exitCode = 1
  console.log(`\n${failures.length} problem(s):`)
  for (const failure of failures) console.log(` - ${failure.split('\n')[0]}`)
} else {
  console.log('\nThe Worker, the schema and every endpoint answered as the code expects.')
}

process.exit(exitCode)
