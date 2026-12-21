#!/usr/bin/env node
/**
 * A link to one tool page should unfurl with that tool's name, not the generic
 * site card. This renders docs/brand/share-card.html once per tool with the same
 * fields the pages use, fits the long names and taglines, and writes
 * public/share/<name>.jpg at 1200×630. Output is committed because not every
 * environment runs a browser to build, and the build must stay offline.
 *
 * Run after changing the card or a tagline: `npm run build:share`.
 */
import { mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const template = pathToFileURL(fileURLToPath(new URL('../docs/brand/share-card.html', import.meta.url))).href
const output = fileURLToPath(new URL('../public/share/', import.meta.url))
await mkdir(output, { recursive: true })

const shareName = (project) => project.name.toLowerCase().replace(/[^a-z0-9]+/g, '')

const browser = await chromium.launch()
let total = 0
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(template, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)

  for (const project of projects) {
    await page.evaluate(
      (data) => window.render(data),
      {
        name: project.name,
        tagline: project.tagline,
        discipline: project.discipline,
        moment: project.moment.note,
        accent: project.accent,
      },
    )
    const file = join(output, `${shareName(project)}.jpg`)
    await page.screenshot({ path: file, type: 'jpeg', quality: 62 })
    const { size } = await stat(file)
    total += size
    console.log(`  ${shareName(project)}.jpg  ${(size / 1024).toFixed(1)} KiB`)
  }
} finally {
  await browser.close()
}

console.log(`Wrote ${projects.length} share cards to public/share, ${(total / 1024).toFixed(1)} KiB.`)
