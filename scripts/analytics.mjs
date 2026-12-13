/**
 * The one place that knows which counter the site talks to, and whether it is
 * allowed to talk to it at all.
 *
 * GoatCounter was chosen because it keeps no cookies and no identifiers: it
 * stores separate daily tables of "this page, this browser, this country" and
 * nothing that links them, so there is no profile of a person to leak.
 *
 * The counter is loaded by a guard rather than by a plain script tag, for two
 * reasons:
 *
 *   - the hub reloads itself once when a deploy has removed the bundle its
 *     cached HTML asked for (index.html). That second load is the same visit, so
 *     it must not be counted twice;
 *   - nothing is sent at all until the GoatCounter site exists, because a count
 *     posted to a site that is not there only produces a 400 in the console.
 *
 * The site code is public — it is in the page — while the API token stays a
 * repository secret.
 */
import { readFile } from 'node:fs/promises'

export const analytics = JSON.parse(await readFile(new URL('../src/data/analytics.json', import.meta.url), 'utf8'))

/** Off until the counter's account exists; see the note in analytics.json. */
export const analyticsEnabled = analytics.enabled === true

/**
 * The guard every page carries. It reads its own attributes, so the decision
 * lives in one file and no page has a copied snippet to drift away. A recovery
 * reload carries ?boot=, and that load is not counted.
 */
export const analyticsLoader = () =>
  `<script data-counter="${analyticsEnabled ? 'on' : 'off'}" data-count="${analytics.dashboard}/count">(function(){var s=document.currentScript;if(s.getAttribute('data-counter')!=='on')return;if(/[?&]boot=/.test(location.search))return;var c=document.createElement('script');c.async=true;c.src='${analytics.script}';c.setAttribute('data-goatcounter',s.getAttribute('data-count'));document.head.appendChild(c)})()</script>`

/** True when a page already carries the guard, so it is never added twice. */
export const hasAnalytics = (html) => html.includes('data-counter=')
