import { expect, test } from '@playwright/test';

/**
 * The counter is loaded by a guard in the page, not by a plain tag, for two
 * reasons that both showed up as real faults:
 *
 *  - the hub reloads itself once when a deploy has removed the bundle its cached
 *    HTML asked for, and that second load is the same visit, so it must not be
 *    counted twice;
 *  - nothing may be sent while the GoatCounter account does not exist, because a
 *    count posted to a missing site only leaves a 400 in the console.
 *
 * The first test holds in both states: whether the counter is on or off, a
 * recovery reload makes no request. The second proves the guard is in the page
 * and that no plain tag would count the page before the guard runs.
 */

const COUNTER = /goatcounter\.com|gc\.zgo\.at/;

test('a recovery reload does not ask the counter again', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => {
    if (COUNTER.test(request.url())) requests.push(request.url());
  });

  await page.goto('./?boot=1700000000000', { waitUntil: 'networkidle' });

  expect(requests).toEqual([]);
});

test('the page carries a guard, and no plain counter tag', async ({ request }) => {
  const html = await (await request.get('./')).text();

  expect(html).toContain('data-counter=');
  expect(html).toContain('boot=');
  expect(html).not.toMatch(/<script[^>]*\ssrc="https:\/\/gc\.zgo\.at/);
});
