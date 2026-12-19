#!/usr/bin/env node
/**
 * The cards read one snapshot, public/versions.json, written by `npm run
 * versions` from each tool's own status.json or package.json. A snapshot that
 * quietly drifts from what the tools publish would show a stale chip with no
 * warning, so this check compares every entry with its source.
 *
 * It talks to the network, so it runs on the weekly schedule rather than on
 * every pull request.
 */
import { readFile } from 'node:fs/promises'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const snapshot = JSON.parse(await readFile('public/versions.json', 'utf8')).tools
const VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/

const failures = []
const lines = []
const unpublished = []

const repoName = (project) => project.repo.replace(/\/+$/, '').split('/').pop()

async function getJson(url) {
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { 'cache-control': 'no-cache', 'user-agent': 'Sokeri version check' },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return await response.json()
}

for (const project of projects) {
  const entry = snapshot[project.id]
  if (!entry) {
    failures.push(`${project.name}: no entry in public/versions.json`)
    continue
  }
  if (!entry.version) {
    unpublished.push(project.name)
    continue
  }

  const name = repoName(project)
  const packageUrl = (branch) => `https://raw.githubusercontent.com/ErdalBirinci/${name}/${branch}/package.json`

  try {
    let published
    if (entry.source === 'package.json') {
      try {
        published = await getJson(packageUrl('main'))
      } catch {
        published = await getJson(packageUrl('master'))
      }
    } else {
      published = await getJson(new URL('status.json', project.live).href)
    }
    if (typeof published.version !== 'string' || !VERSION.test(published.version)) {
      throw new Error(`version is "${published.version}"`)
    }
    if (published.version !== entry.version) {
      throw new Error(`snapshot says ${entry.version}, ${entry.source} says ${published.version}`)
    }
    lines.push(`OK   ${project.name.padEnd(15)} ${entry.version.padEnd(10)} ${entry.source}`)
  } catch (error) {
    failures.push(`${project.name}: ${error.message}`)
  }
}

for (const line of lines.sort()) console.log(line)
for (const name of unpublished.sort()) {
  console.log(`SKIP ${name.padEnd(15)} publishes no version, so its card has no chip`)
}

if (failures.length) {
  console.error('\nThe version snapshot does not match what the tools publish:')
  for (const failure of failures.sort()) console.error(`  - ${failure}`)
  console.error('\nRun `npm run versions` and commit the result.')
  process.exit(1)
}

console.log(
  `\n${lines.length} of ${projects.length} versions match their source${
    unpublished.length
      ? `; ${unpublished.length} ${unpublished.length === 1 ? 'publishes' : 'publish'} none`
      : ''
  }.`,
)
