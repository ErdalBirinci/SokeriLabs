#!/usr/bin/env node
/**
 * The hub makes claims about tools it does not contain: that a tool installs,
 * that it works offline, that its repository carries the MIT licence. Those
 * claims used to be true only by memory — a tool that dropped its service
 * worker kept its "Works offline" chip until someone noticed.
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

const failures = []
// The hub link is read from the static HTML; a few tools render it from
// JavaScript, which this check cannot see without a browser.
const advisories = { hubLink: [], og: [], canonical: [] }
const lines = []

const fetchWith = (url, init = {}) =>
  fetch(url, {
    redirect: 'follow',
    cache: 'no-store',
    headers: { 'user-agent': 'Sokeri family check (+https://erdalbirinci.github.io/SokeriLabs/)' },
    signal: AbortSignal.timeout(20_000),
    ...init,
  })

async function get(url) {
  try {
    const response = await fetchWith(url)
    if (!response.ok) return { ok: false, status: response.status }
    return { ok: true, status: response.status, body: await response.text() }
  } catch (error) {
    return { ok: false, status: 0, error: error.message }
  }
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

  const sw = await get(new URL('sw.js', project.live).href)
  const offline = project.groups.includes('offline')
  const installable = project.groups.includes('installable')

  if (offline && !sw.ok) {
    failures.push(`${project.name}: claims "Works offline" but ${new URL('sw.js', project.live).href} answers ${sw.status || 'nothing'}`)
  }
  if (installable) {
    if (!manifest.ok) {
      failures.push(`${project.name}: claims "Installable" but publishes no manifest`)
    } else if (!DISPLAY.has(display)) {
      failures.push(`${project.name}: claims "Installable" but its manifest display is "${display}"`)
    }
    if (!sw.ok) {
      failures.push(`${project.name}: claims "Installable" but publishes no service worker`)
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

console.log(`\nEvery installable, offline and licence claim in projects.json matches the live tools.`)
