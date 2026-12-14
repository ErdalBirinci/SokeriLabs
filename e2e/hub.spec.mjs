import { expect, test } from '@playwright/test';

/**
 * The hub gained three ways to move through the same fifteen tools: the day
 * map, the filter row and the per-tool pages. Each one is only useful if it
 * actually narrows the grid or lands on a real page, so that is what is checked
 * here rather than a screenshot of the result.
 */

test('the day map places every tool and opens one', async ({ page }) => {
  await page.goto('./');

  const map = page.locator('.days');
  await expect(map.locator('.dayband')).toHaveCount(6);
  await expect(map.locator('button')).toHaveCount(15);

  await map.getByRole('button', { name: /SokeriJet/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { level: 3, name: 'SokeriJet' })).toBeVisible();
});

test('the mobile menu reaches the sections and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');

  const button = page.locator('.nav__menu');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-label', 'Open sections');
  await expect(page.locator('.nav__links')).toBeHidden();

  await button.click();
  const panel = page.locator('#nav-mobile');
  await expect(panel).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'true');

  await panel.getByRole('link', { name: 'Tools', exact: true }).click();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/#projects$/);
});

test('a filter and a search narrow the grid and stay in the URL', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('.projects__grid .card');

  await page.getByRole('button', { name: 'On Android' }).click();
  await expect(cards).toHaveCount(1);
  await expect(page).toHaveURL(/filter=android/);

  await page.getByRole('button', { name: /^All / }).click();
  await page.getByRole('searchbox', { name: 'Search the tools' }).fill('cycle');
  await expect(cards).toHaveCount(1);
  await expect(page).toHaveURL(/q=cycle/);
  await expect(cards.first()).toContainText('SokeriCycle');

  await page.reload();
  await expect(cards).toHaveCount(1);
  await expect(page.getByRole('searchbox', { name: 'Search the tools' })).toHaveValue('cycle');
});

test('the need explorer narrows the shelf and keeps the choice in the URL', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('.projects__grid .card');
  await expect(cards).toHaveCount(15);

  const food = page.getByRole('button', { name: /Food & nutrition/ });
  await food.click();
  await expect(food).toHaveAttribute('aria-pressed', 'true');
  await expect(cards).toHaveCount(3);
  await expect(cards.filter({ hasText: 'SokeriMenu' })).toHaveCount(1);
  await expect(page).toHaveURL(/need=food/);
  await expect(page.locator('.projects__found')).toContainText('Food & nutrition');

  // The choice survives a reload, because it is part of the shareable URL.
  await page.reload();
  await expect(cards).toHaveCount(3);

  await page.getByRole('button', { name: /Show every need/ }).click();
  await expect(cards).toHaveCount(15);
  await expect(page).not.toHaveURL(/need=/);
});

test('a tool can be found by the problem its category names', async ({ page }) => {
  await page.goto('./?q=nutrition');
  const cards = page.locator('.projects__grid .card');
  await expect(cards).toHaveCount(3);
  await expect(cards.filter({ hasText: 'SokeriPlate' })).toHaveCount(1);
  await expect(cards.filter({ hasText: 'SokeriQuest' })).toHaveCount(1);
  await expect(cards.filter({ hasText: 'SokeriMenu' })).toHaveCount(1);
});

test('the offline filter only offers tools that publish a service worker', async ({ page }) => {
  await page.goto('./?filter=offline');
  const cards = page.locator('.projects__grid .card');

  await expect(cards).toHaveCount(10);
  await expect(cards.filter({ hasText: 'SokeriTune' })).toHaveCount(0);
  await expect(cards.filter({ hasText: 'SokeriShield' })).toHaveCount(1);
});

test('the title opens the preview and closing returns focus to it', async ({ page }) => {
  await page.goto('./');

  const opener = page.locator('.card').first().getByRole('button', { name: /open the interface preview/i });
  await opener.click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
});

test('a tool has a static page of its own', async ({ page }) => {
  await page.goto('./tools/sokerijet/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('SokeriJet');
  await expect(page.locator('.tp__shot')).toHaveCount(3);
  await expect(page.getByRole('link', { name: /All 15 tools/ })).toBeVisible();
});

test('a mistyped name still finds the tool', async ({ page }) => {
  await page.goto('./?q=sokerishild');
  const cards = page.locator('.projects__grid .card');

  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('SokeriShield');
});

test('an everyday word finds the tool that answers it', async ({ page }) => {
  await page.goto('./?q=workout');
  const cards = page.locator('.projects__grid .card');

  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('SokeriSport');
});

test('a tool preview can be linked with ?tool=', async ({ page }) => {
  await page.goto('./?tool=sokerijet');
  const dialog = page.getByRole('dialog');

  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText('SokeriJet');
  await expect(page).toHaveURL(/tool=sokerijet/);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/tool=/);
});

test('opening a card puts the tool in the URL', async ({ page }) => {
  await page.goto('./');
  await page.locator('.card').first().getByRole('button', { name: /open the interface preview/i }).click();

  await expect(page).toHaveURL(/tool=sokeripilot/);
});

test('an offline visit says the copy may be old', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.locator('.offline')).toHaveCount(0);

  await context.setOffline(true);
  await expect(page.locator('.offline')).toBeVisible();

  await context.setOffline(false);
  await expect(page.locator('.offline')).toHaveCount(0);
});

test('four starting paths sit between the finder and the grid', async ({ page }) => {
  await page.goto('./');

  const paths = page.locator('.path');
  await expect(paths).toHaveCount(4);
  for (const path of await paths.all()) {
    await expect(path.locator('.path__step')).toHaveCount(3);
  }

  const first = paths.first();
  await expect(first.getByRole('heading', { level: 3 })).toHaveText('Newly diagnosed');
  await expect(first.getByRole('link', { name: /SokeriQuest/ })).toHaveAttribute(
    'href',
    'https://erdalbirinci.github.io/SokeriQuest/',
  );
  await expect(page.locator('.paths__note')).toContainText('not medical advice');

  const finder = await page.locator('#finder').boundingBox();
  const section = await page.locator('#paths').boundingBox();
  const grid = await page.locator('#projects').boundingBox();
  expect(finder.y).toBeLessThan(section.y);
  expect(section.y).toBeLessThan(grid.y);
});

test('the device check answers from the browser, not the network', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto('./');
  const button = page.getByRole('button', { name: 'Check this device' });
  await button.focus();
  const before = requests.length;
  await page.keyboard.press('Enter');

  const results = page.locator('.device__item');
  await expect(results).toHaveCount(6);
  await expect(page.locator('.device__list')).toBeVisible();
  await expect(results.filter({ hasText: 'SokeriPilot' })).toContainText('Limited');
  await expect(page.locator('.device__button')).toHaveText('Check again');
  await expect(page.locator('.device__output')).toHaveAttribute('aria-live', 'polite');

  // The answer comes from the browser: the click adds no request at all.
  expect(requests.length).toBe(before);
});

test('the tool modal shows its version and live check', async ({ page }) => {
  await page.goto('./?tool=sokerijet');

  const line = page.locator('.modal__health');
  await expect(line).toContainText(/v\d+\.\d+\.\d+/);
  await expect(line).toContainText(/reachable, checked/);
});

// A service worker answers from its own cache before page.route sees the
// request, and it claims the page while the page is still loading. Aborting
// sw.js only stops the registration, not a worker that has already claimed the
// page, so whether these mocks win was a matter of timing. Blocking the worker
// for this test removes the race.
test('the language switch moves the address and keeps the site in that language', async ({ page }) => {
  await page.goto('./');
  const picker = page.locator('.nav__actions .lang select');
  await expect(picker).toHaveValue('en');
  const options = await picker.locator('option').allInnerTexts();
  expect(options).toEqual(['English', 'Türkçe', 'Español', 'Deutsch', 'Français', 'Português']);

  await picker.selectOption('tr');
  await expect(page).toHaveURL(/\/SokeriLabs\/tr\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Küçük araçlar');
  await expect(page.getByRole('link', { name: 'Araçlar', exact: true })).toBeVisible();
  // The Turkish page shows the same fifteen tools, with their Turkish copy.
  await expect(page.locator('.projects__grid .card')).toHaveCount(15);
  await expect(page.locator('.projects__grid .card').first()).toContainText('SokeriPilot');

  // The language is part of the address, so a reload keeps it.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Küçük araçlar');

  // Each of the other languages has its own address and its own words.
  for (const [code, headline] of [
    ['es', 'Herramientas pequeñas'],
    ['de', 'Kleine Werkzeuge'],
    ['fr', 'De petits outils'],
    ['pt', 'Pequenas ferramentas'],
  ]) {
    await page.locator('.nav__actions .lang select').selectOption(code);
    await expect(page).toHaveURL(new RegExp(`/SokeriLabs/${code}/$`));
    await expect(page.locator('.projects__grid .card')).toHaveCount(15);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  }

  // And the switch goes back to English rather than a translated address.
  await page.locator('.nav__actions .lang select').selectOption('en');
  await expect(page).toHaveURL(/\/SokeriLabs\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Small tools');
});

test.describe('with the service worker blocked', () => {
  test.use({ serviceWorkers: 'block' });

  test('the tool modal says when version and live data are missing', async ({ page }) => {
    await page.route('**/versions.json', (route) => route.fulfill({ json: { tools: {} } }));
    await page.route('**/live.json', (route) =>
      route.fulfill({
        json: { checked: '2026-12-10', tools: { sokerijet: { reachable: false, status: 0 } } },
      }),
    );

    await page.goto('./?tool=sokerijet');

    await expect(page.locator('.modal__health')).toHaveText(
      'Version not published · no answer on 10 Dec 2026',
    );
  });
});
