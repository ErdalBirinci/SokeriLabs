#!/usr/bin/env node
/**
 * The per-tool pages, the sitemap and the ItemList are written after Vite
 * finishes, so nothing in the repository would notice one of them missing or
 * pointing at a stylesheet that no longer exists. This checks the built output
 * against the same projects.json the page was generated from.
 */
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

const DIST = 'dist'
const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const failures = []

const exists = async (path) => {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

const hub = await readFile(join(DIST, 'index.html'), 'utf8')
const hubCss = hub.match(/<link[^>]+href="([^"]+\.css)"/)?.[1] ?? ''

if (!hub.includes('"@type":"ItemList"')) failures.push('dist/index.html has no ItemList structured data')
if (hubCss && !(await exists(join(DIST, hubCss.replace(/^\/SokeriLabs\//, ''))))) {
  failures.push(`the hub links ${hubCss}, which is not in dist`)
}

for (const project of projects) {
  const file = join(DIST, 'tools', project.id, 'index.html')
  if (!(await exists(file))) {
    failures.push(`dist/tools/${project.id}/index.html is missing`)
    continue
  }
  const page = await readFile(file, 'utf8')
  if (!page.includes(project.name)) failures.push(`${project.id}: the page does not name the tool`)
  if (!page.includes(`${project.id}/`)) failures.push(`${project.id}: the canonical URL is wrong`)
  if (!page.includes('application/ld+json')) failures.push(`${project.id}: no structured data`)
  const licence = project.licence ?? 'Not published'
  if (!page.includes(`<dt>Licence</dt><dd>${licence}</dd>`)) {
    failures.push(`${project.id}: the licence row does not say ${licence}`)
  }
  for (const shot of project.preview) {
    if (!page.includes(shot.file)) failures.push(`${project.id}: screenshot ${shot.file} is not on the page`)
  }
  if (hubCss && !page.includes(hubCss)) failures.push(`${project.id}: the page does not use the built stylesheet`)
}

const toolsIndex = join(DIST, 'tools', 'index.html')
if (!(await exists(toolsIndex))) {
  failures.push('dist/tools/index.html is missing')
} else {
  const page = await readFile(toolsIndex, 'utf8')
  for (const project of projects) {
    if (!page.includes(`tools/${project.id}/`)) failures.push(`the tools index does not link ${project.id}`)
  }
}

const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8').catch(() => '')
for (const project of projects) {
  if (!sitemap.includes(`tools/${project.id}/`)) failures.push(`sitemap.xml does not list ${project.id}`)
}

const versions = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
for (const project of projects) {
  if (!(project.id in versions)) failures.push(`versions.json has no entry for ${project.id}`)
}

if (failures.length) {
  console.error('Generated pages are incomplete:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

console.log(
  `${projects.length} tool pages, the tools index, sitemap.xml and the ItemList match the project list.`,
)
