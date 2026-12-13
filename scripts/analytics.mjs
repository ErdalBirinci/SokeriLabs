/**
 * The one place that knows which counter the site talks to.
 *
 * GoatCounter was chosen because it keeps no cookies and no identifiers: it
 * stores separate daily tables of "this page, this browser, this country" and
 * nothing that links them, so there is no profile of a person to leak and no
 * consent banner to design. The site code is public — it is in the script tag
 * of every page — while the API token stays a repository secret.
 */
import { readFile } from 'node:fs/promises'

export const analytics = JSON.parse(await readFile(new URL('../src/data/analytics.json', import.meta.url), 'utf8'))

/** The tag every page carries. One attribute, no queue, no inline code. */
export const analyticsTag = () =>
  `<script data-goatcounter="${analytics.dashboard}/count" async src="${analytics.script}"></script>`

/** True when a page already carries the tag, so it is never added twice. */
export const hasAnalytics = (html) => html.includes('data-goatcounter=')
