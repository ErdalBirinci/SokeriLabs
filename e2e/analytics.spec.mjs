import { expect, test } from '@playwright/test';

/**
 * The counter is our own: a Worker in `analytics/`, loaded by a guard in the
 * page. Two things must stay true whatever its state:
 *
 *  - no third-party counter is loaded. The old GoatCounter script is gone, and
 *    the only request that may leave the page is to an address the publisher
 *    owns;
 *  - a recovery reload is the same visit, so it is not counted twice.
 *
 * The tracker itself is served from the site, so it is checked as a file rather
 * than by watching a network call that only happens when the counter is on.
 */

const THIRD_PARTY = /goatcounter\.com|gc\.zgo\.at/;

test('no third-party counter is loaded', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto('./', { waitUntil: 'networkidle' });

  expect(requests.filter((url) => THIRD_PARTY.test(url))).toEqual([]);
});

test('a recovery reload does not count the visit', async ({ page }) => {
  const sent = [];
  page.on('request', (request) => {
    if (request.url().includes('/collect')) sent.push(request.url());
  });

  await page.goto('./?boot=1700000000000', { waitUntil: 'networkidle' });

  expect(sent).toEqual([]);
});

test('the page carries a guard, and no plain counter tag', async ({ request }) => {
  const html = await (await request.get('./')).text();

  expect(html).toContain('data-counter=');
  expect(html).toContain('boot=');
  expect(html).not.toMatch(/<script[^>]*\ssrc="https:\/\/gc\.zgo\.at/);
});

test('the tracker is served from the site and keeps its visitor id in a cookie', async ({ request }) => {
  const response = await request.get('./analytics.js');

  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain('sokeri-visitor');
  expect(body).toContain('/collect');
  expect(body).toContain('doNotTrack');
  // The refusal is read before the visitor id is read or written.
  expect(body).toContain('sokeri-optout');
  expect(body).toMatch(/mode !== 'on' \|\| refused\(\)/);
});

test('the privacy notice can turn the counter off, and the choice sticks', async ({ page, context }) => {
  await page.goto('./privacy.html', { waitUntil: 'networkidle' });
  // The tracker writes the visitor id on the site root path, so the refusal must
  // remove exactly that cookie.
  await context.addCookies([{ name: 'sokeri-visitor', value: 'already-there', domain: '127.0.0.1', path: '/' }]);
  expect((await context.cookies()).find((cookie) => cookie.name === 'sokeri-visitor')).toBeTruthy();

  const button = page.locator('[data-counter-toggle]');
  await expect(button).toBeVisible();

  await button.click();

  const refused = await context.cookies();
  expect(refused.find((cookie) => cookie.name === 'sokeri-optout')?.value).toBe('1');
  expect(refused.find((cookie) => cookie.name === 'sokeri-visitor')).toBeUndefined();
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('[data-counter-toggle]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('[data-counter-toggle]').click();
  const allowed = await context.cookies();
  expect(allowed.find((cookie) => cookie.name === 'sokeri-optout')).toBeUndefined();
});
