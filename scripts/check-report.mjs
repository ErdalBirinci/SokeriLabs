#!/usr/bin/env node
/**
 * The monthly report's advice lines only appear once the counter has more than
 * fifty views in thirty days, and live traffic is still far below that. This
 * runs the same pure builder against a large fake /stats answer with tools that
 * get clicks and tools that get reads but no clicks, so every advice branch and
 * the per-tool table are exercised before real traffic reaches them.
 *
 * It also keeps the honesty rule in place: a small sample must withhold the
 * advice and say only that the sample is small.
 */
import { readFile } from 'node:fs/promises'
import { buildReport } from './monthly-report.mjs'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const failures = []
const check = (condition, message) => {
  if (!condition) failures.push(message)
}

const bigStats = {
  total: 120,
  generated: '2026-12-15T12:00:00.000Z',
  range: { start: '2026-11-16T00:00:00.000Z', end: '2026-12-15T12:00:00.000Z' },
  today: 9,
  thisHour: 1,
  visitors: { today: 20, returning: 8 },
  live: { views: 1, visitors: 1 },
  daily: Array.from({ length: 12 }, (_, index) => ({
    day: `2026-12-${String(index + 4).padStart(2, '0')}`,
    views: 10,
  })),
  paths: [
    { name: '/SokeriLabs/', views: 80 },
    { name: '/SokeriLabs/tools/sokerijet/', views: 12 },
    { name: '/SokeriLabs/tr/', views: 6 },
    { name: '/SokeriLabs/tools/sokeripilot/', views: 6 },
    { name: '/SokeriLabs/tools/sokerisport/', views: 5 },
    { name: '/SokeriLabs/tools/sokeriextension/', views: 4 },
    { name: '/SokeriLabs/tr/tools/sokerijet/', views: 4 },
    { name: '/SokeriLabs/tools/sokerisynth/', views: 3 },
  ],
  clicks: [
    { name: 'tool · /SokeriLabs/tools/sokerijet/', views: 7 },
    { name: 'section · #projects', views: 5 },
    { name: 'outbound · erdalbirinci.github.io/SokeriJet/', views: 5 },
    { name: 'tool · /SokeriLabs/tr/tools/sokerisport/', views: 2 },
    { name: 'outbound · other.example.org/not-a-tool/', views: 2 },
    { name: 'outbound · erdalbirinci.github.io/SokeriSport/', views: 1 },
    { name: 'donate · https://buy.stripe.com/test', views: 2 },
  ],
  countries: [
    { name: 'FI', views: 100 },
    { name: 'TR', views: 20 },
  ],
  referrers: [{ name: 'direct', views: 120 }],
  browsers: [
    { name: 'Chrome', views: 90 },
    { name: 'Safari', views: 30 },
  ],
}

const big = buildReport(bigStats, projects, { month: '2026-12', retentionDays: 90 })

// The per-tool table: views summed across languages, clicks matched by tool id,
// tools without data left out, rows sorted by clicks first.
const tableStart = big.page.indexOf('| Tool | Page views | Clicks on its link | Opens of its own site |')
check(tableStart >= 0, 'the per-tool table is missing from the page')
const sectionLines = big.page.slice(tableStart).split('\n')
const tableEnd = sectionLines.findIndex((line, index) => index > 1 && !line.startsWith('| '))
const tableLines = sectionLines.slice(2, tableEnd)
check(tableLines[0] === '| SokeriJet | 16 | 7 | 5 |', `SokeriJet row is wrong: ${tableLines[0]}`)
check(tableLines[1] === '| SokeriSport | 5 | 2 | 1 |', `SokeriSport row is wrong: ${tableLines[1]}`)
check(tableLines[2] === '| SokeriPilot | 6 | 0 | 0 |', `SokeriPilot row is wrong: ${tableLines[2]}`)
check(tableLines[3] === '| SokeriExtension | 4 | 0 | 0 |', `SokeriExtension row is wrong: ${tableLines[3]}`)
check(tableLines[4] === '| SokeriSynth | 3 | 0 | 0 |', `SokeriSynth row is wrong: ${tableLines[4]}`)
check(!tableLines.join(' ').includes('not-a-tool'), 'an outbound click to another site must not become a tool row')
check(tableLines.length === 5, `expected 5 tool rows, got ${tableLines.length}`)
check(!big.page.includes('| SokeriShield |'), 'a tool with no data must not get a row')

// Every advice line the large sample should trigger, once each.
const advice = big.advice
const has = (pattern, label) => check(advice.some((line) => pattern.test(line)), `missing advice: ${label}`)
has(/^The hub takes 72% of reads and the tool pages 28%\./, 'hub versus tool pages')
has(/^`\/SokeriLabs\/` alone is 67% of all reads\./, 'top page share')
has(/^The tool link readers follow most is SokeriJet: 7 clicks beside 16 views of its page, and its live site was opened 5 times\./, 'most followed tool link and opens')
has(/^SokeriPilot got 6 reads of its page and no click on its link\./, 'silent tool: SokeriPilot')
has(/^SokeriExtension got 4 reads of its page and no click on its link\./, 'silent tool: SokeriExtension')
has(/^SokeriSynth got 3 reads of its page and no click on its link\./, 'silent tool: SokeriSynth')
has(/^The Donate button was followed 2 times\./, 'Donate button')
has(/^Every visit came in directly:/, 'all visits direct')
check(
  advice.filter((line) => line.includes('reads of its page and no click')).length === 3,
  'only the three tools with reads and no clicks get a silent-tool line',
)
check(advice.length === 8, `expected 8 advice lines, got ${advice.length}`)
check(!big.page.includes('Only 120 views'), 'the small-sample line must not appear with a large sample')

// The honesty rule: a small sample withholds the advice.
const smallStats = { ...bigStats, total: 8, paths: bigStats.paths.slice(0, 3), clicks: [], referrers: [{ name: 'direct', views: 8 }] }
const small = buildReport(smallStats, projects, { month: '2026-12', retentionDays: 90 })
check(small.advice.length === 1, `a small sample must give one advice line, got ${small.advice.length}`)
check(/^Only 8 views in 30 days,/.test(small.advice[0] ?? ''), 'the small-sample line is wrong')
check(small.page.includes('| SokeriJet | 12 | 0 | 0 |'), 'the per-tool table must still appear for a small sample')

if (failures.length) {
  console.error('The monthly report check failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(`The per-tool table matches and all ${advice.length} advice lines appear with a large fake sample; a small sample still withholds them.`)
