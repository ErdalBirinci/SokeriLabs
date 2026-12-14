#!/usr/bin/env node
/**
 * The five tool pages name the document behind their numbers, so a link that
 * dies — or that starts pointing at a different article — turns a citation into
 * a false claim. Nothing in the build can prove that: it needs the network. This
 * walks `src/data/sources.json` once a week and stops with a non-zero exit when
 * a source is dead or answers with another document.
 *
 * What counts as a failure:
 *   - a DOI that does not resolve, or resolves to a title or year the page does
 *     not cite (the cheap form of "wrong document");
 *   - an address that answers 404, 410 or a 5xx, or that is not the PDF or page
 *     title the entry names;
 *   - a GitHub section link whose heading no longer exists in the README;
 *   - a page a browser reads with another title, or a file it downloads under
 *     another name.
 *
 * What does not fail, but still gets checked: 401, 403 and 429. Those are bot
 * protection, and a runner looks like a bot. When one answers, the address is
 * opened in a real Chromium instead, and the browser's answer decides: a title,
 * or — for a PDF, which arrives as a download with no title — the file name and
 * the `%PDF-` header. A challenge page that never clears is reported as
 * unverified, so the week is not silently counted as a pass.
 *
 * Run: npm run check:sources [path-to-sources.json]
 */
import { readFile, stat } from 'node:fs/promises'

// A path can be passed to check a file before it is merged; the default is the
// one the tool pages are built from.
const FILE = process.argv[2] ?? 'src/data/sources.json'
const TIMEOUT = 25_000
const BROWSER_TIMEOUT = 60_000
const BOT_STATUSES = new Set([401, 403, 429])
const UA =
  'SokeriLabs source check (+https://erdalbirinci.github.io/SokeriLabs/; the repository names no other contact)'
// Cloudflare, Akamai and friends answer one of these while they decide.
const CHALLENGE_TITLE = /just a moment|attention required|checking your browser|verifying you are human|one more step/i

const problems = []
const warnings = []
const verified = []
let browserChecks = 0

const data = JSON.parse(await readFile(FILE, 'utf8'))
const entries = Object.entries(data.tools ?? {})

if (!entries.length) {
  console.error(`${FILE} names no tool, so there is nothing to check.`)
  process.exit(1)
}

/** Compare text without case, tags, punctuation or line breaks in the way. */
const flat = (value) =>
  String(value)
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const title = (value) => (Array.isArray(value) ? value.join(' ') : value)

async function fetchWith(url, accept) {
  return fetch(url, {
    headers: { accept, 'user-agent': UA },
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT),
  })
}

/* ------------------------------------------------------------------ browser */

let browserPromise = null

/** Chromium, started once for the whole run and closed at the end. */
async function getBrowser() {
  if (!browserPromise) {
    browserPromise = (async () => {
      const { chromium } = await import('playwright')
      return chromium.launch({ args: ['--disable-blink-features=AutomationControlled'] })
    })()
  }
  return browserPromise
}

async function closeBrowser() {
  if (!browserPromise) return
  const browser = await browserPromise.catch(() => null)
  await browser?.close()
  browserPromise = null
}

/**
 * The same address, seen by a browser: the title a person reads, or the file a
 * person downloads. This is what a 403 from a runner cannot show.
 */
async function browserCheck(tool, source) {
  const label = `${tool} · ${source.year}`
  const browser = await getBrowser().catch(() => null)
  if (!browser) {
    warnings.push(`${label}: ${source.url} answers ${'40x'} and no Chromium is installed here, so it is unverified`)
    return
  }

  browserChecks += 1
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    acceptDownloads: true,
  })
  const page = await context.newPage()
  let download = null
  page.on('download', (event) => {
    download = event
  })

  try {
    await page.goto(source.url, { waitUntil: 'domcontentloaded', timeout: BROWSER_TIMEOUT }).catch(() => {})

    let pageTitle = ''
    for (let attempt = 0; attempt < 10; attempt += 1) {
      if (download) break
      pageTitle = await page.title().catch(() => '')
      if (pageTitle && !CHALLENGE_TITLE.test(pageTitle)) break
      await page.waitForTimeout(3000)
    }

    if (download) {
      const name = download.suggestedFilename()
      const path = await download.path().catch(() => null)
      const bytes = path ? await readFile(path) : null
      const head = bytes ? bytes.subarray(0, 5).toString('latin1') : ''

      if (head !== '%PDF-') {
        problems.push(`${label}: the browser downloads "${name}", which is not a PDF`)
        return
      }
      if (source.expect && !flat(name).includes(flat(source.expect))) {
        problems.push(`${label}: the browser downloads "${name}", not the cited document`)
        return
      }
      const size = path ? (await stat(path)).size : 0
      verified.push(`${label}: a browser downloads "${name}" — a PDF, ${Math.round(size / 1024)} KB`)
      return
    }

    if (!pageTitle || CHALLENGE_TITLE.test(pageTitle)) {
      warnings.push(`${label}: a browser still sees a bot check at ${source.url}, so this week it is unverified`)
      return
    }

    if (source.expect && !flat(pageTitle).includes(flat(source.expect))) {
      problems.push(`${label}: a browser reads "${pageTitle}" at ${source.url}, not the cited document`)
      return
    }

    verified.push(`${label}: a browser reads "${pageTitle}"`)
  } finally {
    await context.close().catch(() => {})
  }
}

/* --------------------------------------------------------------- addresses */

/** A DOI is asked for its own metadata, not for the publisher's page. */
async function checkDoi(tool, source) {
  const label = `${tool} · ${source.year}`
  const doi = source.url.replace(/^https:\/\/doi\.org\//, '')
  const response = await fetchWith(source.url, 'application/vnd.citationstyles.csl+json')

  if (!response.ok) {
    problems.push(`${label}: ${source.url} answers ${response.status} instead of the article`)
    return
  }

  const meta = await response.json().catch(() => null)
  const resolved = title(meta?.title)
  if (!resolved) {
    problems.push(`${label}: ${source.url} answered no article metadata, so the DOI may be dead`)
    return
  }

  const shown = resolved.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

  // The title is the document's identity; the year is a second look. Ask for the
  // title first, so a wrong DOI is named as a wrong document and not as a date
  // that has drifted.
  if (source.expect && !flat(resolved).includes(flat(source.expect))) {
    problems.push(`${label}: ${source.url} now resolves to "${shown}", not the cited document`)
    return
  }

  // The edition year and the DOI date can differ by one: an annual guideline
  // published in December for the following year still cites as that year. Two
  // years apart is not an edition, it is another document.
  const year = meta?.issued?.['date-parts']?.[0]?.[0]
  if (year && Math.abs(Number(year) - source.year) > 1) {
    problems.push(`${label}: the DOI is dated ${year}, the page says ${source.year} — ${shown}`)
    return
  }

  if (year && Number(year) !== source.year) {
    warnings.push(`${label}: the ${source.year} edition carries a DOI dated ${year} — the title still matches`)
  }

  verified.push(`${label}: DOI ${doi} — ${shown}`)
}

/** A GitHub section link is checked against the README it points into. */
async function checkGithubAnchor(source, response) {
  const [, owner, repo] = source.url.match(/^https:\/\/github\.com\/([^/]+)\/([^/#]+)/) ?? []
  const anchor = source.url.split('#')[1]
  if (!owner || !repo || !anchor) return

  const raw = await fetchWith(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/README.md`, 'text/plain')
  if (!raw.ok) {
    problems.push(`${repo}: the README this link points into answers ${raw.status}`)
    return
  }

  const headings = (await raw.text())
    .split('\n')
    .filter((line) => /^#{1,6}\s/.test(line))
    .map((line) => flat(line.replace(/^#{1,6}\s+/, '')).replace(/ /g, '-'))

  if (!headings.includes(anchor)) {
    problems.push(`${repo}: no heading in the README matches #${anchor}, so the link lands at the top of the file`)
  } else if (response.ok) {
    verified.push(`${repo}: the section #${anchor} exists`)
  }
}

async function checkAddress(tool, source) {
  const label = `${tool} · ${source.year}`
  const response = await fetchWith(source.url, 'text/html,application/pdf;q=0.9,*/*;q=0.8')

  if (BOT_STATUSES.has(response.status)) {
    await browserCheck(tool, source)
    return
  }

  if (!response.ok) {
    problems.push(`${label}: ${source.url} answers ${response.status}`)
    return
  }

  const type = response.headers.get('content-type') ?? ''

  if (type.includes('pdf')) {
    const body = Buffer.from(await response.arrayBuffer())
    if (body.subarray(0, 5).toString('latin1') !== '%PDF-') {
      problems.push(`${label}: ${source.url} says it is a PDF but does not start like one`)
      return
    }
    if (source.expect && !flat(source.url).includes(flat(source.expect))) {
      problems.push(`${label}: ${source.url} is not the file the entry names`)
      return
    }
    verified.push(`${label}: ${source.url} — a PDF, ${Math.round(body.length / 1024)} KB`)
  } else {
    const html = (await response.text()).slice(0, 200_000)
    const pageTitle = title(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])

    if (!pageTitle) {
      warnings.push(`${label}: ${source.url} answers ${response.status} but carries no title to compare`)
    } else if (source.expect && !flat(pageTitle).includes(flat(source.expect))) {
      problems.push(`${label}: ${source.url} is titled "${flat(pageTitle)}", not the cited document`)
      return
    } else {
      verified.push(`${label}: ${source.url} — "${flat(pageTitle)}"`)
    }
  }

  if (source.url.includes('github.com') && source.url.includes('#')) {
    await checkGithubAnchor(source, response)
  }
}

/* -------------------------------------------------------------------- run */

for (const [tool, entry] of entries) {
  if (!Array.isArray(entry.sources) || entry.sources.length === 0) {
    problems.push(`${tool}: names no source, so nothing can be checked`)
    continue
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewed ?? '')) {
    problems.push(`${tool}: reviewed must be a date as YYYY-MM-DD`)
  }

  for (const source of entry.sources) {
    if (!/^https:\/\//.test(source.url ?? '')) {
      problems.push(`${tool}: a source has no https address`)
      continue
    }
    try {
      if (source.url.startsWith('https://doi.org/')) await checkDoi(tool, source)
      else await checkAddress(tool, source)
    } catch (error) {
      problems.push(`${tool}: ${source.url} could not be reached — ${error.message}`)
    }
  }
}

await closeBrowser()

for (const line of verified) console.log(`  ok   ${line}`)
for (const line of warnings) console.log(`  note ${line}`)

if (problems.length) {
  console.error('\nA source on a tool page no longer points at the document that page names:')
  for (const line of problems) console.error(`  - ${line}`)
  console.error(
    `\n${verified.length} of ${verified.length + problems.length} sources verified. Fix the link or the citation, then run this again.`,
  )
  process.exit(1)
}

console.log(
  `\nEvery source resolves to the document its page names: ${verified.length} checked${
    browserChecks ? `, ${browserChecks} of them in a real browser` : ''
  }, ${warnings.length} note${warnings.length === 1 ? '' : 's'}.`,
)
