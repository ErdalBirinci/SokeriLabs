#!/usr/bin/env node
/**
 * The published site is a static page whose whole point is that it loads fast
 * and works offline, so its weight is a budget, not an accident. These numbers
 * are set a little above the current build and are meant to catch a regression
 * (a new dependency, an unoptimised screenshot) rather than to be aspirational.
 */
import { readdir, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

const DIST = 'dist'
const KIB = 1024

const BUDGET = {
  // Raised from 1200 KiB when the PNG icon set (Apple touch, legacy favicon,
  // Android and maskable) was added: those files are 45 KiB of the total and
  // are cached once rather than per visit. The headroom this leaves is for
  // screenshot and copy changes, not for a new dependency.
  // Raised from 1420 KiB when the seven new tools landed with six preview
  // screenshots each (~1.3 MiB of WebP): the ceiling follows the tool count,
  // and the headroom stays for copy and image changes rather than for a new
  // dependency. Removing three.js from the hero took the script bundle down by
  // roughly two thirds, so the growth is all screenshots.
  // Raised from 1790 KiB when the fifteen per-tool pages, the tools index and
  // the sitemap were generated: they are small HTML files with no new images or
  // dependencies, and the hub itself did not grow by more than a few kilobytes.
  // Raised from 1980 KiB when each tool page gained its own 1200×630 link
  // preview (15 JPEGs, ~300 KiB). Only a link unfurler fetches those, never a
  // visitor, but they are still published bytes, so they count.
  // Raised from 2300 KiB when SokeriMenu joined with three preview screenshots
  // and a share card: the ceiling follows the tool count, not a new dependency.
  // Raised from 2400 KiB when every page gained a Turkish twin: the extra
  // weight is one HTML file per page (a few kilobytes each, gzipped to under
  // two), no new image and no new dependency. The scripts budget is unchanged.
  // Raised from 2800 KiB when the site reached six languages: ninety more HTML
  // pages (fifteen tool pages, an index, a limits table, a changelog and a hub
  // copy per language) and five dictionaries in the bundle. A visitor downloads
  // one language, not six: the per-asset budgets and the preview budget did not
  // move, and the HTML a visitor reads is still a few kilobytes gzipped.
  // Raised from 4200 KiB when the sixteenth tool joined with three preview
  // screenshots, its share card and its own generated pages in six languages:
  // the ceiling follows the tool count, not a new dependency. Raised again from
  // 4300 KiB for the site's own counter (one first-party tracker, about 5 KiB)
  // and the longer privacy notice it needs.
  // Raised from 4400 KiB when SokeriMap joined with three preview screenshots,
  // its share card and its own generated pages in six languages: the ceiling
  // follows the tool count, not a new dependency.
  // Raised from 4700 KiB when SokeriPregnant and Sokeri Kids joined with six
  // preview screenshots, two share cards and their generated pages in six
  // languages: the ceiling follows the tool count, not a new dependency.
  total: 5200 * KIB,
  scripts: 780 * KIB,
  asset: 512 * KIB,
  // The entry bundle carries the app and the English content; the five other
  // languages are separate chunks that a visitor on that language fetches with
  // the entry (the hub copy preloads them). One dictionary is about 50 KiB, so
  // a translation that quietly returns to the entry bundle breaks this line.
  entry: 300 * KIB,
  preview: 60 * KIB,
  // Raised from 480 KiB when the fifteen tools reached 37 preview screenshots:
  // the gallery grows with every new tool, so the ceiling tracks it rather than
  // pretending the set stays the same size.
  // Raised from 1360 KiB for the fifteenth tool's three screenshots, and from
  // 1420 KiB for the sixteenth's.
  // Raised from 1500 KiB for the seventeenth tool's three screenshots, and from
  // 1650 KiB for the eighteenth and nineteenth tools' six screenshots.
  previews: 1800 * KIB,
  // The site card plus one card per tool, from public/share/.
  // Raised from 390 KiB when the seventeenth share card pushed the set over it,
  // and from 430 KiB for the eighteenth and nineteenth cards.
  social: 480 * KIB,
  share: 32 * KIB,
  icon: 32 * KIB,
  // The brand film and its subtitles are published at /video/ and linked from
  // the closing section. No page loads them until a visitor asks for them, so
  // they have their own ceiling and stay out of the page weight above.
  film: 36 * 1024 * KIB,
}

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name)
      return entry.isDirectory() ? listFiles(path) : Promise.resolve([path])
    }),
  )
  return nested.flat()
}

const files = await listFiles(DIST).catch(() => {
  console.error('No dist directory. Run `npm run build` first.')
  process.exit(1)
})

const measured = await Promise.all(
  files.map(async (file) => ({ path: relative(DIST, file).split('\\').join('/'), bytes: (await stat(file)).size })),
)
measured.sort((a, b) => b.bytes - a.bytes)

const sum = (list) => list.reduce((total, file) => total + file.bytes, 0)
const kib = (bytes) => `${(bytes / KIB).toFixed(1)} KiB`

const film = measured.filter((file) => file.path.startsWith('video/'))
const page = measured.filter((file) => !file.path.startsWith('video/'))
const scripts = page.filter((file) => ['.js', '.css'].includes(extname(file.path)))
const previews = page.filter((file) => file.path.startsWith('preview/'))
const shares = page.filter((file) => file.path.startsWith('share/'))
const social = page.filter((file) => file.path === 'og.jpg').concat(shares)
const icons = page.filter((file) => /^(?:apple-touch-icon|favicon-32|icon-[\w-]+)\.png$/.test(file.path))

const failures = []
const check = (label, bytes, limit) => {
  if (bytes > limit) failures.push(`${label} is ${kib(bytes)}, over the ${kib(limit)} budget`)
}

console.log('Largest files in dist:')
for (const file of page.slice(0, 8)) console.log(`  ${kib(file.bytes).padStart(10)}  ${file.path}`)
console.log(
  `\nTotal ${kib(sum(page))} of ${kib(BUDGET.total)} · scripts ${kib(sum(scripts))} of ${kib(
    BUDGET.scripts,
  )} · previews ${kib(sum(previews))} of ${kib(BUDGET.previews)} · film ${kib(sum(film))} of ${kib(
    BUDGET.film,
  )}`,
)

const entry = page.find((file) => /^assets\/index-[\w-]+\.js$/.test(file.path))

check('the whole site', sum(page), BUDGET.total)
check('the film files', sum(film), BUDGET.film)
if (!entry) failures.push('the entry bundle is missing from assets/')
else check(`the entry bundle (${entry.path})`, entry.bytes, BUDGET.entry)
check('all scripts and styles', sum(scripts), BUDGET.scripts)
check('all preview images', sum(previews), BUDGET.previews)
for (const file of measured) {
  if (extname(file.path) === '.js' || extname(file.path) === '.css') check(file.path, file.bytes, BUDGET.asset)
}
for (const file of previews) check(file.path, file.bytes, BUDGET.preview)
check('all link-preview images', sum(social), BUDGET.social)
for (const file of shares) check(file.path, file.bytes, BUDGET.share)
for (const file of icons) check(file.path, file.bytes, BUDGET.icon)

if (failures.length) {
  console.error('\nBudget exceeded:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log('\nEvery budget is met.')
