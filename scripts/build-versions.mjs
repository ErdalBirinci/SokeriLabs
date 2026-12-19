#!/usr/bin/env node
/**
 * The cards used to ask each tool's own site for status.json: seven requests on
 * every visit, seven tools with no chip, and a different answer if one repository
 * was unreachable. This writes one snapshot the page reads instead — status.json
 * where a tool publishes it, its package.json otherwise — so the hub makes a
 * single request and every tool with a published version shows the same chip.
 */
import { readFile, writeFile } from 'node:fs/promises'

const PROJECTS = 'src/data/projects.json'
const OUTPUT = 'public/versions.json'
const VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/
const HEADERS = { 'user-agent': 'Sokeri Labs version snapshot (+https://erdalbirinci.github.io/SokeriLabs/)' }

const projects = JSON.parse(await readFile(PROJECTS, 'utf8'))

async function getJson(url) {
  try {
    const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12_000) })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

const repoName = (project) => project.repo.replace(/\/+$/, '').split('/').pop()

async function snapshot(project) {
  const name = repoName(project)
  let version = null
  let source = null

  const status = await getJson(new URL('status.json', project.live).href)
  if (typeof status?.version === 'string' && VERSION.test(status.version)) {
    version = status.version
    source = 'status.json'
  }

  if (!version) {
    for (const branch of ['main', 'master']) {
      const pkg = await getJson(`https://raw.githubusercontent.com/ErdalBirinci/${name}/${branch}/package.json`)
      if (typeof pkg?.version === 'string' && VERSION.test(pkg.version)) {
        version = pkg.version
        source = 'package.json'
        break
      }
    }
  }

  const repository = await getJson(`https://api.github.com/repos/ErdalBirinci/${name}`)
  const updated = typeof repository?.pushed_at === 'string' ? repository.pushed_at.slice(0, 10) : null

  return { version, source, updated }
}

const tools = {}
for (const project of projects) {
  tools[project.id] = await snapshot(project)
  const entry = tools[project.id]
  console.log(
    `${project.name.padEnd(15)} ${(entry.version ?? 'no version').padEnd(12)} ${(entry.source ?? '—').padEnd(13)} ${
      entry.updated ?? '—'
    }`,
  )
}

await writeFile(OUTPUT, `${JSON.stringify({ tools }, null, 2)}\n`)
const missing = Object.entries(tools).filter(([, entry]) => !entry.version).map(([id]) => id)
console.log(`\nWrote ${OUTPUT} for ${projects.length} tools${missing.length ? `; no version found for ${missing.join(', ')}` : ''}.`)
