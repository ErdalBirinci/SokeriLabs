#!/usr/bin/env node
/**
 * "Not one of them phones home" is the promise the whole site is built on, and
 * nothing tested it. This opens each published tool in Chromium, scrolls its
 * landing page, and lists every network request the page makes. A request to any
 * host other than GitHub Pages fails the check, unless the host is listed below
 * with a reason.
 *
 * It is a weekly job, not a pull-request check: the addresses are hosted in
 * other repositories, and a third-party site that is slow should not block a
 * deploy. A tool that does not answer is reported and skipped here, because
 * `check:live` is the check that decides reachability.
 *
 * Run: npm run check:promise (needs Chromium: npx playwright install chromium)
 */
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))

// Hosts a tool may contact, with the reason it is allowed. Keep this empty
// until a tool genuinely needs a host, and record why beside it.
const ALLOWED_HOSTS = new Map([])

const OWN_HOST = 'erdalbirinci.github.io'
const SKIP = /^(?:data|blob|about|javascript):/
const failures = []
let answered = 0
const skipped = []

const browser = await chromium.launch()

for (const project of projects) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const requests = new Map()
  page.on('request', (request) => {
    const url = request.url()
    if (SKIP.test(url)) return
    requests.set(url, (requests.get(url) ?? 0) + 1)
  })

  let status = 0
  let loadError = null
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await page.goto(project.live, { waitUntil: 'load', timeout: 25_000 })
      status = response ? response.status() : 0
      loadError = null
    } catch (error) {
      status = 0
      loadError = error
    }
    if (status >= 200 && status < 400) break
    await page.waitForTimeout(2000)
  }

  if (status < 200 || status >= 400) {
    skipped.push(`${project.name} (${status || loadError?.message?.slice(0, 60) || 'no answer'})`)
    console.log(`SKIP ${project.name.padEnd(16)} did not answer with HTTP 2xx or 3xx (${status || 'network error'})`)
    await context.close()
    continue
  }

  // Trigger anything lazy-loaded below the fold, then give late fetches a moment.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {})
  await page.waitForTimeout(1500)
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
  await page.waitForTimeout(1500)

  const urls = [...requests.keys()]
  const outside = []
  for (const url of urls) {
    let host = ''
    try {
      host = new URL(url).host
    } catch {
      failures.push(`${project.name}: unreadable request URL ${url.slice(0, 120)}`)
      continue
    }
    if (host === OWN_HOST) continue
    if (ALLOWED_HOSTS.has(host)) continue
    outside.push(url)
  }

  answered += 1
  if (outside.length) {
    for (const url of outside) {
      const host = new URL(url).host
      failures.push(`${project.name}: requests ${host} — ${url.slice(0, 140)}`)
    }
    console.log(`FAIL ${project.name.padEnd(16)} ${urls.length} requests, ${outside.length} outside its own site`)
  } else {
    console.log(`OK   ${project.name.padEnd(16)} ${urls.length} requests, all to its own site`)
  }
  await context.close()
}

await browser.close()

if (failures.length) {
  console.error('\nA tool contacted a site other than its own:')
  for (const failure of failures) console.error(`  - ${failure}`)
  console.error('Fix the tool, or add the host to ALLOWED_HOSTS in scripts/check-promise.mjs with a reason.')
  process.exit(1)
}

console.log(
  `\n${answered} of ${projects.length} tools answered and stayed on their own site` +
    (skipped.length ? `; ${skipped.length} did not answer and were skipped: ${skipped.join(', ')}` : '.'),
)
