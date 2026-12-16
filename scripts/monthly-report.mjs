#!/usr/bin/env node
/**
 * One page a month, from the site's own counter.
 *
 * The dashboard is for looking; this is for deciding. It reads the same /stats
 * answer the deploy reads, and writes `docs/monthly/<year>-<month>.md` with the
 * totals, the pages and clicks that stand out, and the few conclusions the
 * numbers actually support.
 *
 * Two rules keep it honest:
 *
 *   - a small sample is named as a small sample, and the advice is withheld
 *     while it is small, because "the top page is 60% of two views" is noise;
 *   - every number is what the counter recorded, so reloads, bots and a reader
 *     who never clicks are all in it. The last section says so.
 *
 * Run: npm run report:monthly
 * The same pure builder is run against a large fake answer by
 * `npm run check:report`, so the advice lines stay tested while real traffic is
 * still small.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { analytics, analyticsEnabled } from './analytics.mjs'

export const DAYS = 30
export const SMALL_SAMPLE = 50

const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '—')
const number = (value) => Number(value ?? 0).toLocaleString('en-GB')

/**
 * Build the markdown page from a /stats answer and the project list.
 * Pure: no file reads, no network, no clock.
 */
export function buildReport(stats, projects, { month, retentionDays = 90 } = {}) {
  const rate = (part) => share(part, stats.total)

  /** A table from the rows the Worker already sorted, with a share column. */
  function table(caption, rows, limit = 8) {
    if (!rows?.length) return `${caption}\n\nNothing recorded.\n`
    const body = rows
      .slice(0, limit)
      .map((row) => `| \`${row.name}\` | ${number(row.views)} | ${rate(row.views)} |`)
      .join('\n')
    return `${caption}\n\n| Name | Views | Share of views |\n| --- | ---: | ---: |\n${body}\n`
  }

  const hub = (stats.paths ?? []).filter((row) => !/\/tools\//.test(row.name))
  const tools = (stats.paths ?? []).filter((row) => /\/tools\//.test(row.name))
  const hubViews = hub.reduce((sum, row) => sum + row.views, 0)
  const toolViews = tools.reduce((sum, row) => sum + row.views, 0)
  const topPage = stats.paths?.[0] ?? null
  const topClick = stats.clicks?.[0] ?? null
  const toolClicks = (stats.clicks ?? []).filter((row) => row.name.startsWith('tool · '))
  const donateClicks = (stats.clicks ?? []).find((row) => row.name.startsWith('donate · '))

  // Which tool got the reads, and which got the click on its page link, in any
  // language. A link to a tool page is recorded as `tool · <target>`, so the id
  // sits in the same `tools/<id>/` segment as in the page path.
  const toolIdOf = (value) => /(?:^|\/)tools\/([a-z][a-z0-9-]*)\//.exec(value ?? '')?.[1] ?? null
  const viewsByTool = new Map()
  for (const row of stats.paths ?? []) {
    const id = toolIdOf(row.name)
    if (id) viewsByTool.set(id, (viewsByTool.get(id) ?? 0) + row.views)
  }
  const clicksByTool = new Map()
  for (const row of toolClicks) {
    const id = toolIdOf(row.name.slice(row.name.indexOf('·') + 1))
    if (id) clicksByTool.set(id, (clicksByTool.get(id) ?? 0) + row.views)
  }
  const funnel = projects
    .map((project) => ({
      id: project.id,
      name: project.name,
      views: viewsByTool.get(project.id) ?? 0,
      clicks: clicksByTool.get(project.id) ?? 0,
    }))
    .filter((row) => row.views || row.clicks)
    .sort((a, b) => b.clicks - a.clicks || b.views - a.views || a.name.localeCompare(b.name))
  // A click on the tool's own address is recorded as `outbound · <host><path>`.
  // Every tool lives under the same host, so the match is on host plus path.
  const outboundClicks = (stats.clicks ?? []).filter((row) => row.name.startsWith('outbound · '))
  const livePrefix = (project) => {
    try {
      const url = new URL(project.live)
      return url.host + (url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`)
    } catch {
      return null
    }
  }
  const opensByTool = new Map()
  for (const row of outboundClicks) {
    const target = row.name.slice(row.name.indexOf('·') + 1).trim()
    for (const project of projects) {
      const prefix = livePrefix(project)
      if (prefix && (target === prefix || target.startsWith(prefix))) {
        opensByTool.set(project.id, (opensByTool.get(project.id) ?? 0) + row.views)
        break
      }
    }
  }
  for (const row of funnel) row.opens = opensByTool.get(row.id) ?? 0
  const funnelTable = funnel.length
    ? `| Tool | Page views | Clicks on its link | Opens of its own site |\n| --- | ---: | ---: | ---: |\n${funnel
        .map((row) => `| ${row.name} | ${number(row.views)} | ${number(row.clicks)} | ${number(row.opens ?? 0)} |`)
        .join('\n')}\n`
    : 'No tool page was read and no tool link was clicked.\n'
  const silentTools = funnel.filter((row) => row.views >= 3 && row.clicks === 0)
  const clickedTools = funnel.filter((row) => row.clicks > 0)
  const newVisitors = Math.max((stats.visitors?.today ?? 0) - (stats.visitors?.returning ?? 0), 0)

  // What to do next, only where the numbers carry it.
  const advice = []
  if (stats.total === 0) {
    advice.push('Nothing recorded yet. Deploy the site with the counter on, then run this again in a month.')
  } else if (stats.total < SMALL_SAMPLE) {
    advice.push(
      `Only ${number(stats.total)} views in ${DAYS} days, so this is a map, not a verdict. Read the pages and clicks below, change nothing on their strength alone.`,
    )
  } else {
    if (topPage && hubViews > toolViews * 2) {
      advice.push(
        `The hub takes ${share(hubViews, stats.total)} of reads and the tool pages ${share(toolViews, stats.total)}. A reader stops at the shelf: put the two most clicked tools where the page opens, not below the fold.`,
      )
    }
    if (topPage && topPage.views / stats.total > 0.4) {
      advice.push(
        `\`${topPage.name}\` alone is ${rate(topPage.views)} of all reads. If it is not the tool you want people to use, its wording is doing the work and its neighbours are not.`,
      )
    }
    if (clickedTools.length) {
      const top = clickedTools[0]
      advice.push(
        `The tool link readers follow most is ${top.name}: ${number(top.clicks)} clicks${top.views ? ` beside ${number(top.views)} views of its page` : ''}${top.opens ? `, and its live site was opened ${number(top.opens)} times` : ''}. That page earns the next hour of work, and the tools below it earn a second look at their cards.`,
      )
    }
    for (const row of silentTools.slice(0, 3)) {
      advice.push(
        `${row.name} got ${number(row.views)} reads of its page and no click on its link. Check whether its card and page say who it is for, or whether readers are only passing through.`,
      )
    }
    if (donateClicks) {
      advice.push(`The Donate button was followed ${number(donateClicks.views)} times. Keep its wording.`)
    }
    if ((stats.referrers ?? []).every((row) => row.name === 'direct')) {
      advice.push('Every visit came in directly: no search engine and no shared link yet, so the pages are found by people who already know the address.')
    }
  }

  const page = `# The month in numbers — ${month}

What this site's own counter recorded in the last ${DAYS} days. One page, no
charts: the numbers that decide where the next hour goes.

- **Snapshot:** ${stats.generated.replace('T', ' ').slice(0, 16)} UTC
- **Range:** ${stats.range.start.slice(0, 10)} to ${stats.range.end.slice(0, 10)}
- **Page views:** ${number(stats.total)}
- **Visitors:** ${number(stats.visitors?.today ?? 0)} today (${number(stats.visitors?.returning ?? 0)} seen before today, ${number(newVisitors)} first visit today)
- **Days with a view:** ${number(stats.daily?.length ?? 0)}
- **Rows older than ${retentionDays} days are deleted**, so a month here means thirty days, not all time.

## Pages

${table('Where the reads went, largest first.', stats.paths)}

Hub and tool pages: ${number(hubViews)} views on the front pages, ${number(toolViews)} on tool pages.

## Clicks

${table('What was clicked, and where it went.', stats.clicks)}

${topClick ? `The most followed link is \`${topClick.name}\` with ${number(topClick.views)} clicks (${rate(topClick.views)} of views).` : 'No click was recorded.'}

## Tools: page views and the click on the link

${funnelTable}
A click here is any link on this site that points at a tool's page, in any of
the six languages. Opens of its own site counts clicks on the tool's own
address, listed under Clicks above as \`outbound\`.

## Who came

${table('Country, read at the edge without the address.', stats.countries, 6)}

${table('Referrer: the site or search that sent the visit. `direct` means no referrer.', stats.referrers, 6)}

${table('Browser.', stats.browsers, 5)}

## What the numbers say to work on

${advice.map((line) => `- ${line}`).join('\n')}

## What this cannot tell you

A view is one page the counter accepted, so a reload counts twice and bots are
not filtered. A link opened from a preview card has no referrer and reads as
\`direct\`. A reader who never follows a link leaves no click, so an empty click
table means nobody clicked, not that nobody read. The visitor id is a random
number in a cookie, so a visitor is a browser, not a person.
`

  return { page, advice, funnel }
}

async function main() {
  const now = new Date()
  const month = now.toISOString().slice(0, 7)
  const output = `docs/monthly/${month}.md`

  if (!analyticsEnabled) {
    console.log('The counter is switched off in src/data/analytics.json, so there is nothing to report.')
    process.exit(0)
  }

  const response = await fetch(`${analytics.endpoint.replace(/\/+$/, '')}/stats?days=${DAYS}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  }).catch((error) => {
    console.error(`The counter did not answer: ${error.message}`)
    process.exit(1)
  })

  if (!response.ok) {
    console.error(`The counter answered ${response.status}.`)
    process.exit(1)
  }

  const stats = await response.json()
  const projects = JSON.parse(await readFile('src/data/projects.json', 'utf8'))
  const { page } = buildReport(stats, projects, { month, retentionDays: analytics.retentionDays ?? 90 })

  await mkdir('docs/monthly', { recursive: true })
  const earlier = await readFile(output, 'utf8').catch(() => null)
  await writeFile(output, page)
  console.log(`Wrote ${output}: ${stats.total} views over ${DAYS} days.`)
  // A rerun in the same month replaces the page. The old one is in git, and a
  // report that is filled in twice by accident should say so once.
  if (earlier && earlier !== page) console.log('The earlier file for this month was replaced, not merged.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
