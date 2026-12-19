#!/usr/bin/env node
/**
 * `npm run versions` takes a new snapshot by hand. This refreshes only the
 * values that can move — the published version and the last push date — and
 * keeps the previous value when a repository cannot be read, so a scheduled run
 * never wipes an entry because one request failed.
 *
 * It writes the same file the hub reads; the caller decides what to do with the
 * diff. `--dry-run` prints it and writes nothing.
 */
import { readFile, writeFile } from 'node:fs/promises'

const PROJECTS = 'src/data/projects.json'
const VERSIONS = 'public/versions.json'
const VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/
const HEADERS = {
  'user-agent': 'Sokeri Labs version refresh (+https://erdalbirinci.github.io/SokeriLabs/)',
}
const AUTHORISATION = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}
const dryRun = process.argv.includes('--dry-run')

const projects = JSON.parse(await readFile(PROJECTS, 'utf8'))
const snapshot = JSON.parse(await readFile(VERSIONS, 'utf8'))
const current = snapshot.tools

async function getJson(url, headers = {}) {
  try {
    const response = await fetch(url, {
      headers: { ...HEADERS, ...AUTHORISATION, ...headers },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) return { error: `HTTP ${response.status}` }
    return { json: await response.json() }
  } catch (error) {
    return { error: error.name === 'TimeoutError' ? 'timed out' : error.message }
  }
}

const repository = (project) => new URL(project.repo).pathname.replace(/^\/|\/$/g, '')

async function publishedVersion(project, previous) {
  // Read the file the entry says it came from first, then fall back to the other
  // one: a tool can move from status.json to package.json without breaking the run.
  const order = previous?.source === 'package.json' ? ['package.json', 'status.json'] : ['status.json', 'package.json']
  for (const source of order) {
    const packageBranch = 'main'
    const body =
      source === 'status.json'
        ? await getJson(new URL('status.json', project.live).href)
        : await getJson(`https://raw.githubusercontent.com/${repository(project)}/${packageBranch}/package.json`)
    if (body.json && typeof body.json.version === 'string' && VERSION.test(body.json.version)) {
      return { version: body.json.version, source }
    }
    if (source === 'package.json') {
      const other = packageBranch === 'main' ? 'master' : 'main'
      const fallback = await getJson(`https://raw.githubusercontent.com/${repository(project)}/${other}/package.json`)
      if (fallback.json && typeof fallback.json.version === 'string' && VERSION.test(fallback.json.version)) {
        return { version: fallback.json.version, source }
      }
    }
  }
  return { version: previous?.version ?? null, source: previous?.source ?? null }
}

const tools = {}
const changes = []
const warnings = []

for (const project of projects) {
  const previous = current[project.id] ?? {}
  const repo = await getJson(`https://api.github.com/repos/${repository(project)}`)
  const updated =
    typeof repo.json?.pushed_at === 'string' ? repo.json.pushed_at.slice(0, 10) : previous.updated ?? null
  const { version, source } = await publishedVersion(project, previous)

  tools[project.id] = { version, source, updated }

  if (version !== previous.version || source !== previous.source || updated !== previous.updated) {
    changes.push(
      `${project.name.padEnd(15)} ${(previous.version ?? 'none').padEnd(10)} -> ${(version ?? 'none').padEnd(10)} ${
        previous.updated ?? '—'
      } -> ${updated ?? '—'}`,
    )
  }
  if (!version) warnings.push(`${project.name}: no published version found`)
  if (repo.error) warnings.push(`${project.name}: last push date not read (${repo.error})`)
}

console.log(changes.length ? `Changes:\n${changes.map((line) => `  ${line}`).join('\n')}` : 'No changes.')
for (const warning of warnings) console.warn(`  ! ${warning}`)

if (dryRun) {
  console.log('Dry run: public/versions.json was not written.')
} else if (!changes.length) {
  console.log('Snapshot already current.')
} else {
  await writeFile(VERSIONS, `${JSON.stringify({ tools }, null, 2)}\n`)
  console.log(`Wrote ${VERSIONS}: ${projects.length} tools.`)
}
