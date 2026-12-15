#!/usr/bin/env node
/**
 * The hub links seventeen addresses it does not host. A weekly run asks each one
 * for an answer and records it in public/live.json, which the changelog and the
 * tool pages read. A check that fails because a third-party site is down is a
 * warning for the reader, not a reason to fail a build, so this is a separate
 * scheduled job rather than part of `npm run build`.
 *
 * Run with `--check` to compare the record with what answers now; that exits 1
 * on a mismatch or an unreachable address.
 */
import { readFile, writeFile } from 'node:fs/promises'

const PROJECTS = 'src/data/projects.json'
const OUTPUT = 'public/live.json'
const HEADERS = {
  'user-agent': 'Sokeri Labs live check (+https://erdalbirinci.github.io/SokeriLabs/)',
}
const checkOnly = process.argv.includes('--check')

const projects = JSON.parse(await readFile(PROJECTS, 'utf8'))

async function answer(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const response = await fetch(url, {
        method,
        redirect: 'follow',
        headers: HEADERS,
        signal: AbortSignal.timeout(12_000),
      })
      if (response.ok) return { reachable: true, status: response.status }
      // A HEAD that is refused says nothing about the page; try GET once before
      // recording the address as unreachable.
      if (method === 'GET') return { reachable: false, status: response.status }
    } catch (error) {
      if (method === 'GET') {
        return { reachable: false, status: null, error: error.name === 'TimeoutError' ? 'timed out' : 'no answer' }
      }
    }
  }
  return { reachable: false, status: null }
}

const tools = {}
let reachable = 0
for (const project of projects) {
  const result = await answer(project.live)
  tools[project.id] = result
  if (result.reachable) reachable += 1
  console.log(
    `${project.name.padEnd(15)} ${result.reachable ? 'reachable' : 'NO ANSWER'}${result.status ? ` (${result.status})` : ''}`,
  )
}

const checked = new Date().toISOString().slice(0, 10)
const record = { checked, tools }

// The date alone changes every run; a weekly pull request that only moves that
// date is noise. Rewrite the record only when an answer differs, so the date on
// the page is the date of the last change and not a claim of constant checking.
let previous = null
try {
  previous = JSON.parse(await readFile(OUTPUT, 'utf8'))
} catch {
  previous = null
}
const same = previous
  ? projects.every(
      (project) => Boolean(previous.tools?.[project.id]?.reachable) === Boolean(tools[project.id].reachable),
    )
  : false
if (same) {
  console.log(`No change since ${previous.checked}. ${OUTPUT} was not rewritten.`)
  process.exit(0)
}

if (checkOnly) {
  let recorded
  try {
    recorded = JSON.parse(await readFile(OUTPUT, 'utf8'))
  } catch {
    console.error(`${OUTPUT} is missing. Run this script without --check first.`)
    process.exit(1)
  }
  const problems = []
  for (const project of projects) {
    const was = recorded.tools?.[project.id]?.reachable
    const now = tools[project.id].reachable
    if (was !== now) problems.push(`${project.name}: recorded ${was ? 'reachable' : 'unreachable'}, now ${now ? 'reachable' : 'unreachable'}`)
  }
  if (!reachable) problems.push('no tool answered, so the network is the likely cause rather than seventeen sites')
  if (problems.length) {
    console.error('The live check record no longer matches:')
    for (const problem of problems) console.error(`  - ${problem}`)
    process.exit(1)
  }
  console.log(`The record matches: ${reachable} of ${projects.length} reachable.`)
  process.exit(0)
}

if (!reachable) {
  console.error('No tool answered. The record was not written, so the site keeps the previous one.')
  process.exit(1)
}

await writeFile(OUTPUT, `${JSON.stringify(record, null, 2)}\n`)
console.log(`\nWrote ${OUTPUT}: ${reachable} of ${projects.length} reachable on ${checked}.`)
