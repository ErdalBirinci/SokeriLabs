#!/usr/bin/env node
/**
 * GoatCounter keeps the counts; this copies them into public/traffic.json, which
 * the /traffic page is rendered from at build time.
 *
 * The page is static, so it cannot ask the API itself: the API needs a token,
 * and a token in a public page is a token for everyone. The deploy workflow runs
 * this with GOATCOUNTER_TOKEN and GOATCOUNTER_CODE, before the build. Without a
 * token the snapshot is left alone, so a local build and a fork still work.
 */
import { writeFile } from 'node:fs/promises'
import { analytics, analyticsEnabled } from './analytics.mjs'

const OUTPUT = 'public/traffic.json'
const DAYS = 28
const code = process.env.GOATCOUNTER_CODE?.trim() || analytics.site
const token = process.env.GOATCOUNTER_TOKEN?.trim()

if (!analyticsEnabled) {
  console.log('The counter is switched off in src/data/analytics.json, so no traffic is fetched.')
  process.exit(0)
}

if (!token) {
  console.log('No GOATCOUNTER_TOKEN is set, so public/traffic.json is left as it is.')
  process.exit(0)
}

const base = `https://${code}.goatcounter.com`
// The API wants whole hours.
const hour = (date) => `${date.toISOString().slice(0, 13)}:00:00Z`
const end = new Date()
const start = new Date(end.getTime() - DAYS * 86_400_000)
const range = `start=${hour(start)}&end=${hour(end)}`

async function get(path) {
  const response = await fetch(`${base}/api/v0${path}`, {
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}: ${(await response.text()).slice(0, 200)}`)
  }
  return response.json()
}

/** A list of {name, views} rows, largest first, as GoatCounter returns them. */
const rows = async (page) => {
  const body = await get(`/stats/${page}?${range}&limit=20`)
  return (body.stats ?? []).map((row) => ({ name: row.name, views: row.count }))
}

const [total, hits, referrers, browsers, systems, locations, languages, sizes] = await Promise.all([
  get(`/stats/total?${range}`),
  get(`/stats/hits?${range}&limit=100&daily=true`),
  rows('toprefs'),
  rows('browsers'),
  rows('systems'),
  rows('locations'),
  rows('languages'),
  rows('sizes'),
])

// GoatCounter keeps one row per hour, so "right now" is the current hour and
// today is the day that row belongs to. Everything is UTC, because that is what
// the API reports; the page says so rather than guessing a time zone.
const hourly = []
for (const day of total.stats ?? []) {
  const midnight = new Date(`${day.day}T00:00:00Z`).getTime()
  ;(day.hourly ?? []).forEach((views, hour) => {
    hourly.push({ at: new Date(midnight + hour * 3_600_000).toISOString(), views })
  })
}
hourly.sort((a, b) => a.at.localeCompare(b.at))
const now = new Date()
const thisHourKey = now.toISOString().slice(0, 13)
const todayKey = now.toISOString().slice(0, 10)
const today = (total.stats ?? [])
  .filter((day) => day.day === todayKey)
  .reduce((sum, day) => sum + (day.daily ?? 0), 0)
const thisHour = hourly.find((hour) => hour.at.slice(0, 13) === thisHourKey)?.views ?? 0

const snapshot = {
  generated: new Date().toISOString(),
  provider: analytics.provider,
  site: code,
  dashboard: base,
  range: { start: hour(start), end: hour(end), days: DAYS },
  total: total.total ?? 0,
  today,
  thisHour,
  hours: hourly.slice(-24),
  daily: (total.stats ?? []).map((day) => ({ day: day.day, views: day.daily ?? 0 })),
  paths: (hits.hits ?? []).map((hit) => ({ path: hit.path, title: hit.title ?? '', views: hit.count ?? 0 })),
  referrers,
  browsers,
  systems,
  locations,
  languages,
  sizes,
}

await writeFile(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Wrote ${OUTPUT}: ${snapshot.total} views over ${DAYS} days from ${snapshot.paths.length} paths.`)
