#!/usr/bin/env node
/**
 * The dashboard is a static page, so it is rendered from a snapshot. This asks
 * our own Worker for the last 28 days and writes `public/traffic.json`.
 *
 * The deploy runs it before the build. Without an endpoint, or while the counter
 * is switched off, the last snapshot is left alone, so a local build and a fork
 * still work.
 *
 * Nothing secret is involved: the Worker returns aggregates and holds no token.
 */
import { writeFile } from 'node:fs/promises'
import { analytics, analyticsEnabled } from './analytics.mjs'

const OUTPUT = 'public/traffic.json'
const DAYS = 28

if (!analyticsEnabled) {
  console.log('The counter is switched off in src/data/analytics.json, so no traffic is fetched.')
  process.exit(0)
}

const endpoint = analytics.endpoint.replace(/\/+$/, '')

let snapshot
try {
  const response = await fetch(`${endpoint}/stats?days=${DAYS}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  snapshot = await response.json()
} catch (error) {
  // A counter that is down must not stop a deploy: the page keeps the last
  // snapshot and says when it was taken.
  console.warn(`The counter did not answer (${error.message}), so ${OUTPUT} is left as it is.`)
  process.exit(0)
}

const record = {
  generated: snapshot.generated ?? new Date().toISOString(),
  provider: analytics.provider,
  endpoint,
  retentionDays: analytics.retentionDays ?? 90,
  range: snapshot.range ?? null,
  total: snapshot.total ?? 0,
  today: snapshot.today ?? 0,
  thisHour: snapshot.thisHour ?? 0,
  live: snapshot.live ?? { views: 0, visitors: 0 },
  visitors: snapshot.visitors ?? { today: 0, returning: 0 },
  hours: snapshot.hours ?? [],
  daily: snapshot.daily ?? [],
  paths: snapshot.paths ?? [],
  clicks: snapshot.clicks ?? [],
  countries: snapshot.countries ?? [],
  referrers: snapshot.referrers ?? [],
  browsers: snapshot.browsers ?? [],
  systems: snapshot.systems ?? [],
  languages: snapshot.languages ?? [],
  widths: snapshot.widths ?? [],
}

await writeFile(OUTPUT, `${JSON.stringify(record, null, 2)}\n`)
console.log(
  `Wrote ${OUTPUT}: ${record.total} views over ${DAYS} days, ${record.visitors.today} visitors today.`,
)
