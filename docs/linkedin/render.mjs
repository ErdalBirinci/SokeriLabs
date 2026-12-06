#!/usr/bin/env node
/**
 * Renders the LinkedIn card at 1080x1350 (4:5) with a 2x pixel density, so the
 * exported PNG is 2160x2700 and stays sharp on a retina feed.
 *
 * Fonts and the hero screenshot are inlined as data URIs before the page loads:
 * a file:// page cannot be relied on to fetch them.
 *
 *   node docs/linkedin/render.mjs
 *   node docs/linkedin/render.mjs --scale=1 --out=preview.png
 */
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')

const dataUri = async (path, type) =>
  `data:${type};base64,${(await readFile(path)).toString('base64')}`

const inline = [
  ['../../src/fonts/inter-tight.woff2', 'font/woff2'],
  ['../../src/fonts/instrument-serif-italic.woff2', 'font/woff2'],
  ['../screenshots/hero.png', 'image/png'],
]

let html = await readFile(join(here, 'sokeri-labs-linkedin.html'), 'utf8')
for (const [path, type] of inline) {
  const uri = await dataUri(join(here, path), type)
  html = html.replace(`url('${path}')`, () => `url('${uri}')`)
  html = html.replace(`"${path}"`, () => `"${uri}"`)
}

const arg = (name, fallback) =>
  process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback

const scale = Number(arg('scale', 2))
const output = join(here, arg('out', 'sokeri-labs-linkedin.png'))

const temp = join(tmpdir(), 'sokeri-labs-linkedin.html')
await writeFile(temp, html)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: scale })
await page.goto(`file:///${temp.replace(/\\/g, '/')}`)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: output })
await browser.close()

console.log(`${output} · ${1080 * scale}x${1350 * scale}`)
