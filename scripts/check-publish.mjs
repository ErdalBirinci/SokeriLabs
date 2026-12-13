#!/usr/bin/env node
/**
 * On 13 December 2026 the deploy reported success and the artifact it uploaded
 * was complete, but GitHub Pages stored part of the site as 0 bytes: the hub,
 * the tools index, two tool pages, the manifest, security.txt and most preview
 * images answered 200 with an empty body. A visitor got a blank page and no
 * error to report, and nothing in the repository noticed, because the damage
 * happens after every check has passed and after the upload has finished.
 *
 * This compares the live site with the files the build produced. Every path in
 * dist must answer 200 with the same number of bytes. deploy.yml runs it after
 * publishing and publishes again when it fails, so a half-stored deploy cannot
 * stand unnoticed.
 *
 *   node scripts/check-publish.mjs [--dist=dist] [--base=https://…/SokeriLabs/]
 */
import { readFile, readdir, stat } from 'node:fs/promises'
import { join, relative } from 'node:path'

const option = (name, fallback) =>
  process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const DIST = option('dist', 'dist')
const BASE = option('base', 'https://erdalbirinci.github.io/SokeriLabs/').replace(/\/?$/, '/')

// The edge cache holds a page for ten minutes, so every request carries a stamp
// it has never seen. One stamp is used for the whole run, so a publish that is
// intact is asked for its files once and once only.
const STAMP = `publish=${Date.now().toString(36)}`
const ATTEMPTS = 3

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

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

async function ask(url) {
  let last = { ok: false, status: 0, bytes: 0 }
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        cache: 'no-store',
        headers: {
          'user-agent': 'Sokeri Labs publish check (+https://erdalbirinci.github.io/SokeriLabs/)',
          // GitHub Pages keeps one cached copy per encoding, and its gzip copy
          // of a file has been empty while the plain one was not. Ask for the
          // plain bytes so this check reports what is stored, not what a
          // compression step made of it.
          'accept-encoding': 'identity',
        },
        signal: AbortSignal.timeout(20_000),
      })
      const body = Buffer.from(await response.arrayBuffer())
      last = { ok: true, status: response.status, body }
      if (response.ok && body.length > 0) return last
    } catch (error) {
      last = { ok: false, status: 0, bytes: 0, error: error.message }
    }
    if (attempt < ATTEMPTS) await sleep(attempt * 1500)
  }
  return last
}

// A build on Windows writes CRLF where the Linux runner writes LF, and its
// service worker names the cache after a hash of that output. A text file that
// is identical apart from its line endings and that cache name is not a broken
// publish, so both are normalised before the comparison. Binary files are
// compared byte for byte.
const isText = (bytes) => !bytes.includes(0)
const asText = (bytes) =>
  new TextDecoder()
    .decode(bytes)
    .replace(/\r/g, '')
    .replace(/sokeri-labs-[0-9a-f]{12}/g, 'sokeri-labs-<build>')

const files = (await listFiles(DIST)).sort()
const failures = []
let checked = 0

for (const file of files) {
  const path = relative(DIST, file).split('\\').join('/')
  // GitHub Pages does not publish a directory whose name starts with a dot, so
  // .well-known/security.txt is a missing file, not an empty one, and this
  // check does not report it as a broken publish.
  if (path.split('/').some((segment) => segment.startsWith('.'))) continue

  const local = await readFile(file)
  const answer = await ask(`${BASE}${path}?${STAMP}`)
  checked += 1

  if (!answer.ok) {
    failures.push(`${path}: HTTP ${answer.status || answer.error || 'no answer'}`)
  } else if (answer.body.length === 0) {
    failures.push(`${path}: stored as 0 bytes, the build has ${local.length}`)
  } else if (isText(local) && isText(answer.body)) {
    if (asText(local) !== asText(answer.body)) {
      failures.push(`${path}: differs from the build (${answer.body.length} bytes live, ${local.length} in the build)`)
    }
  } else if (Buffer.compare(local, answer.body) !== 0) {
    failures.push(`${path}: ${answer.body.length} bytes live, the build has ${local.length}`)
  }
}

if (failures.length) {
  console.error(`The publish is incomplete: ${failures.length} of ${checked} files do not match the build.`)
  for (const failure of failures) console.error(`  - ${failure}`)
  console.error('\nPublish again. GitHub Pages has stored an intact artifact as empty files before.')
  process.exit(1)
}

console.log(`All ${checked} published files match the build.`)
