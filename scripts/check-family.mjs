#!/usr/bin/env node
/**
 * The hub makes claims about tools it does not contain: that a tool installs,
 * that it works offline, that its repository carries the MIT licence, and what
 * the tool keeps on the device. Those claims used to be true only by memory —
 * a tool that dropped its service worker kept its "Works offline" chip until
 * someone noticed, and one that never wrote to localStorage still said so.
 *
 * This reads src/data/projects.json and checks each claim against the tool's
 * own site, so the data cannot drift silently. It talks to the network, which
 * is why it runs on the weekly schedule beside check:status rather than gating
 * every pull request.
 *
 * Claim failures exit non-zero. The three advisory lists (a back link to the
 * hub, an og:image, a canonical URL) live in the tools' own repositories, so
 * they are reported but do not fail this repository's build.
 */
import { readFile } from 'node:fs/promises'

const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
const GROUPS = new Set(['browser', 'android', 'installable', 'offline'])
const DISPLAY = new Set(['standalone', 'fullscreen', 'minimal-ui'])
const STORES = [
  { label: 'localStorage', pattern: /localstorage/i },
  { label: 'IndexedDB', pattern: /indexeddb/i },
  { label: 'chrome.storage', pattern: /chrome\.storage/i },
]
// A README that says "does not write it to localStorage" is not a storage claim.
const NEGATION = /\b(?:not|no|never|nothing|without|cannot|can't|doesn't|don't|isn't|aren't)\b/i

const failures = []
// The hub link is read from the static HTML; a few tools render it from
// JavaScript, which this check cannot see without a browser.
const advisories = { hubLink: [], og: [], canonical: [] }
const lines = []

const fetchWith = (url, init = {}) =>
  fetch(url, {
    redirect: 'follow',
    cache: 'no-store',
    headers: {
      'user-agent': 'Sokeri family check (+https://erdalbirinci.github.io/SokeriLabs/)',
      // GitHub Pages keeps one cached copy per Accept-Encoding. Its gzip copy of
      // a page can be a 0-byte document while the identity copy is complete,
      // which reads as a missing tool. Ask for the plain document instead.
      'accept-encoding': 'identity',
    },
    signal: AbortSignal.timeout(20_000),
    ...init,
  })

// A tool site can answer with a 5xx, a timeout or an empty document while a
// deployment rolls over. That is a moment, not a claim failure, so a fetch is
// tried again before it counts against the tool.
const ATTEMPTS = 3
const TRANSIENT = new Set([408, 425, 429, 500, 502, 503, 504])
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * `text: false` asks only whether the file exists. A service worker is proof
 * enough by its 200: GitHub Pages keeps a 0-byte copy of some files beside the
 * complete one (the gzip copy of `/SokeriQuest/sw.js` is 0 bytes today), and a
 * copying accident is not a missing service worker. Pages that are read for
 * their words still need a body.
 */
async function get(url, { text = true } = {}) {
  let last = { ok: false, status: 0 }
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const response = await fetchWith(url)
      if (!response.ok) {
        last = { ok: false, status: response.status }
        if (!TRANSIENT.has(response.status)) return last
      } else {
        const body = await response.text()
        if (body.trim().length > 0 || !text) return { ok: true, status: response.status, body }
        last = { ok: false, status: response.status, error: 'empty response body' }
      }
    } catch (error) {
      last = { ok: false, status: 0, error: error.message }
    }
    if (attempt < ATTEMPTS) await sleep(attempt * 1000)
  }
  return last
}

const repoName = (project) => project.repo.replace(/\/+$/, '').split('/').pop()

/** The href of the first <link> whose rel contains the named value. */
function linkHref(html, rel) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!new RegExp(`rel=["']${rel}["']`, 'i').test(tag)) continue
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1]
    if (href) return href
  }
  return null
}

/** True when a sentence in the README says the tool uses this store, not that it avoids it. */
function claimsStore(text, pattern) {
  for (const line of text.split(/\r?\n/)) {
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      if (pattern.test(sentence) && !NEGATION.test(sentence)) return true
    }
  }
  return false
}

/** The repository README on main or master, used to check what it says about storage. */
async function readmeFor(project) {
  const name = repoName(project)
  for (const branch of ['main', 'master']) {
    const result = await get(`https://raw.githubusercontent.com/ErdalBirinci/${name}/${branch}/README.md`)
    if (result.ok) return result.body
  }
  return null
}

/** LICENSE can sit on main or master; both are checked before calling it missing. */
async function hasLicenceFile(project) {
  const name = repoName(project)
  for (const branch of ['main', 'master']) {
    const result = await get(`https://raw.githubusercontent.com/ErdalBirinci/${name}/${branch}/LICENSE`)
    if (result.ok && result.body.trim().length > 0) return true
  }
  return false
}

for (const project of projects) {
  const unknown = project.groups.filter((group) => !GROUPS.has(group))
  if (unknown.length) failures.push(`${project.name}: unknown group ${unknown.join(', ')}`)

  if (project.licence !== 'MIT' && project.licence !== null) {
    failures.push(`${project.name}: licence is "${project.licence}", expected "MIT" or null`)
  }

  const platform = project.platform ?? ''
  const claimsInstall = /\binstallable\b|\bpwa\b/i.test(platform)
  const claimsOffline = /\boffline\b/i.test(platform)
  const claimsNoInstall = /\bno install(?:ation)?\b/i.test(platform)
  if (claimsNoInstall && project.groups.includes('installable')) {
    failures.push(`${project.name}: platform says "no install" but the tool is listed as installable`)
  }
  if (claimsInstall && !project.groups.includes('installable')) {
    failures.push(`${project.name}: platform says "installable" but the installable group is missing`)
  }
  if (claimsOffline && !project.groups.includes('offline')) {
    failures.push(`${project.name}: platform says "offline" but the offline group is missing`)
  }

  const storage = project.storage ?? ''
  const memoryClaim = /\bmemory\b/i.test(storage)
  const storeClaims = STORES.filter((store) => store.pattern.test(storage))
  if (memoryClaim || storeClaims.length) {
    const readme = await readmeFor(project)
    if (!readme) {
      failures.push(`${project.name}: no README to verify the storage claim`)
    } else {
      if (memoryClaim && !/\b(?:memory|closing the tab|closed the tab|discard(?:s|ed)?)\b/i.test(readme)) {
        failures.push(`${project.name}: storage says memory, but the README does not say the data is dropped`)
      }
      for (const store of storeClaims) {
        if (!claimsStore(readme, store.pattern)) {
          failures.push(`${project.name}: storage says ${store.label}, but the README does not claim it`)
        }
      }
      if (memoryClaim && storeClaims.length === 0) {
        for (const store of STORES) {
          if (claimsStore(readme, store.pattern)) {
            failures.push(`${project.name}: storage says memory, but the README says it uses ${store.label}`)
          }
        }
      }
    }
  }

  const page = await get(project.live)
  if (!page.ok) {
    failures.push(`${project.name}: ${project.live} did not answer (${page.error ?? `HTTP ${page.status}`})`)
    lines.push(`FAIL ${project.name.padEnd(15)} site unreachable`)
    continue
  }

  const manifestHref = linkHref(page.body, 'manifest')
  const manifest = manifestHref ? await get(new URL(manifestHref, project.live).href) : { ok: false }
  let display = null
  if (manifest.ok) {
    try {
      display = JSON.parse(manifest.body).display ?? null
    } catch {
      failures.push(`${project.name}: ${new URL(manifestHref, project.live).href} is not valid JSON`)
    }
  }

  const swUrl = new URL('sw.js', project.live).href
  const sw = await get(swUrl, { text: false })
  const offline = project.groups.includes('offline')
  const installable = project.groups.includes('installable')

  // One message for the service worker, whatever the claim: two messages for one
  // missing file used to read as a contradiction ("publishes no service worker"
  // and "answers 200" in the same run).
  if (!sw.ok) {
    const claims = [installable ? 'Installable' : '', offline ? 'Works offline' : ''].filter(Boolean)
    const reason = sw.status ? `answers ${sw.status}${sw.error ? ` (${sw.error})` : ''}` : `answers nothing (${sw.error ?? 'no response'})`
    if (claims.length) failures.push(`${project.name}: claims "${claims.join('" and "')}" but ${swUrl} ${reason}`)
  }
  if (installable) {
    if (!manifest.ok) {
      // "Answers 200 with 0 bytes" is a Pages copying fault, so it is named as
      // one instead of a missing manifest: the file is in the repository.
      const manifestUrl = manifestHref ? new URL(manifestHref, project.live).href : `${project.live} (no manifest link)`
      const reason = manifest.status
        ? `answers ${manifest.status}${manifest.error ? ` (${manifest.error})` : ''}`
        : `answers nothing (${manifest.error ?? 'no response'})`
      failures.push(`${project.name}: claims "Installable" but ${manifestUrl} ${reason}`)
    } else if (!DISPLAY.has(display)) {
      failures.push(`${project.name}: claims "Installable" but its manifest display is "${display}"`)
    }
  }

  if (project.licence === 'MIT' && !(await hasLicenceFile(project))) {
    failures.push(`${project.name}: claims the MIT licence but the repository has no LICENSE file`)
  }
  if (project.licence === null && (await hasLicenceFile(project))) {
    failures.push(`${project.name}: the repository now has a LICENSE file, so licence should not be null`)
  }

  if (!/SokeriLabs/.test(page.body)) advisories.hubLink.push(project.name)
  if (!page.body.match(/property=["']og:image["']/i)) advisories.og.push(project.name)
  if (!linkHref(page.body, 'canonical')) advisories.canonical.push(project.name)

  lines.push(
    `OK   ${project.name.padEnd(15)} installable:${installable ? 'yes' : 'no '} offline:${offline ? 'yes' : 'no '} licence:${project.licence ?? '—'}`,
  )
}

for (const line of lines.sort()) console.log(line)

for (const [claim, names] of Object.entries(advisories)) {
  if (names.length) console.log(`TODO ${(claim === 'hubLink' ? 'hub link' : claim).padEnd(10)} ${names.length} of ${projects.length}: ${names.join(', ')}`)
}

if (failures.length) {
  console.error('\nThe hub claims something the tools do not publish:')
  for (const failure of failures.sort()) console.error(`  - ${failure}`)
  console.error('\nFix the tool, or correct src/data/projects.json.')
  process.exit(1)
}

console.log(`\nEvery installable, offline, licence, storage and platform claim in projects.json matches the tools.`)
