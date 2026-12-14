/**
 * The one place that knows which counter the site talks to, and whether it is
 * allowed to talk to it at all.
 *
 * The counter is our own: a Cloudflare Worker in `analytics/` that stores page
 * views and clicks in D1 and answers the dashboard. There is no third-party
 * script, so the only request that leaves the page goes to an address the
 * publisher owns.
 *
 * The tracker is loaded by a guard rather than by a plain script tag, for two
 * reasons:
 *
 *   - the hub reloads itself once when a deploy has removed the bundle its
 *     cached HTML asked for (index.html). That second load is the same visit, so
 *     it must not be counted twice;
 *   - nothing is sent at all until the Worker's address is set, because a count
 *     posted to an address that does not answer only leaves an error in the
 *     console.
 *
 * The endpoint is public — it is in the page — and that is fine: it accepts a
 * small event and returns aggregates. It holds no secret.
 */
import { readFile } from 'node:fs/promises'

export const analytics = JSON.parse(await readFile(new URL('../src/data/analytics.json', import.meta.url), 'utf8'))

/** Off until the Worker is deployed and its address is written down. */
export const analyticsEnabled = analytics.enabled === true && Boolean(analytics.endpoint)

/**
 * The guard every page carries. It reads its own attributes, so the decision
 * lives in one file and no page has a copied snippet to drift away. A recovery
 * reload carries ?boot=, and that load is not counted.
 */
export const analyticsLoader = () =>
  `<script data-counter="${analyticsEnabled ? 'on' : 'off'}" data-endpoint="${analytics.endpoint}">(function(){var s=document.currentScript;if(s.getAttribute('data-counter')!=='on')return;if(/[?&]boot=/.test(location.search))return;var c=document.createElement('script');c.async=true;c.src='/SokeriLabs/analytics.js';c.setAttribute('data-counter','on');c.setAttribute('data-endpoint',s.getAttribute('data-endpoint'));document.head.appendChild(c)})()</script>`

/** True when a page already carries the guard, so it is never added twice. */
export const hasAnalytics = (html) => html.includes('data-counter=')
