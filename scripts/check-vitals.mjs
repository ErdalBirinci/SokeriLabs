#!/usr/bin/env node
/**
 * Speed budget, measured rather than promised.
 *
 * The weight budget in scripts/check-budget.mjs stops the bundle growing; it
 * cannot see a page that paints late because of a render-blocking script or a
 * layout that jumps when the cards arrive. This loads the production build in
 * Chromium, reads the browser's own first-contentful-paint, largest-contentful-
 * paint and cumulative-layout-shift values from PerformanceObserver, and fails
 * when the median of three cold loads passes the budget below.
 *
 * The numbers come from a local preview with no network throttling and no CPU
 * slow-down, so a fast local machine has headroom to spare; the budget is set
 * to catch a regression, not to grade a field connection. `npm run build` must
 * have run first, because it serves dist/.
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'

const PORT = 4319
const BASE = `http://127.0.0.1:${PORT}/SokeriLabs/`
const VITE = 'node_modules/vite/bin/vite.js'
const RUNS = 3
// Median of three loads, in milliseconds except cls (a unitless score; 0.1 is
// the Web Vitals "good" threshold, and font metrics differ between Windows and
// the Linux runner, so the budget keeps that headroom).
const BUDGET = { fcp: 2000, lcp: 3000, cls: 0.1 }
const ROUTES = [
  { name: 'hub, 1440 px', path: '', width: 1440, height: 900 },
  { name: 'hub, 390 px', path: '', width: 390, height: 844 },
  { name: 'compare, 1440 px', path: 'compare/', width: 1440, height: 900 },
  { name: 'tool page, 1440 px', path: 'tools/sokerijet/', width: 1440, height: 900 },
]

if (!existsSync('dist/index.html')) {
  console.error('dist/index.html is missing. Run `npm run build` first.')
  process.exit(1)
}

const server = spawn(
  process.execPath,
  [VITE, 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' },
)

const stop = () => {
  if (!server.killed) server.kill()
}

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(BASE)
      if (response.ok) return
    } catch {
      // The preview server is not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`the preview server did not answer on ${BASE}`)
}

const observer = () => {
  window.__vitals = { fcp: 0, lcp: 0, cls: 0 }
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint') window.__vitals.fcp = entry.startTime
    }
  }).observe({ type: 'paint', buffered: true })
  new PerformanceObserver((list) => {
    const entries = list.getEntries()
    const last = entries[entries.length - 1]
    if (last) window.__vitals.lcp = last.startTime
  }).observe({ type: 'largest-contentful-paint', buffered: true })
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.__vitals.cls += entry.value
    }
  }).observe({ type: 'layout-shift', buffered: true })
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const failures = []
const browser = await chromium.launch()

try {
  await waitForServer()

  for (const route of ROUTES) {
    const samples = []
    for (let run = 0; run < RUNS; run += 1) {
      const context = await browser.newContext({
        viewport: { width: route.width, height: route.height },
      })
      const page = await context.newPage()
      await page.addInitScript(observer)
      await page.goto(`${BASE}${route.path}`, { waitUntil: 'load' })
      await page.waitForTimeout(700)
      samples.push(await page.evaluate(() => window.__vitals))
      await context.close()
    }

    const result = {
      fcp: median(samples.map((sample) => sample.fcp)),
      lcp: median(samples.map((sample) => sample.lcp)),
      cls: median(samples.map((sample) => sample.cls)),
    }
    const row = `  ${route.name.padEnd(20)} FCP ${result.fcp.toFixed(0).padStart(4)} ms   LCP ${result.lcp
      .toFixed(0)
      .padStart(4)} ms   CLS ${result.cls.toFixed(3)}`
    console.log(row)

    for (const key of Object.keys(BUDGET)) {
      if (!(result[key] <= BUDGET[key])) {
        failures.push(
          `${route.name}: ${key.toUpperCase()} ${result[key].toFixed(key === 'cls' ? 3 : 0)} is over the budget of ${BUDGET[key]}`,
        )
      }
    }
  }
} finally {
  await browser.close()
  stop()
}

if (failures.length) {
  console.error('\nThe speed budget is over:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `\nEvery route is inside the budget (median of ${RUNS} loads): FCP ${BUDGET.fcp} ms, LCP ${BUDGET.lcp} ms, CLS ${BUDGET.cls}.`,
)
