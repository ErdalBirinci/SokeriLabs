import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs'
const projects = JSON.parse(readFileSync(new URL('../src/data/projects.json', import.meta.url), 'utf8'))
const TOOL_COUNT = projects.length
const OFFLINE_COUNT = projects.filter((project) => project.groups.includes('offline')).length

/**
 * The hub gained three ways to move through the same nineteen tools: the day
 * map, the filter row and the per-tool pages. Each one is only useful if it
 * actually narrows the grid or lands on a real page, so that is what is checked
 * here rather than a screenshot of the result.
 */

test('the day map places every tool and opens one', async ({ page }) => {
  await page.goto('./');

  const map = page.locator('.days');
  await expect(map.locator('.dayband')).toHaveCount(6);
  await expect(map.locator('button')).toHaveCount(TOOL_COUNT);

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
  await expect(cards).toHaveCount(TOOL_COUNT);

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
  await expect(cards).toHaveCount(TOOL_COUNT);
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

  await expect(cards).toHaveCount(OFFLINE_COUNT);
  await expect(cards.filter({ hasText: 'SokeriMap' })).toHaveCount(1);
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
  await expect(page.getByRole('link', { name: new RegExp(`All ${TOOL_COUNT} tools`) })).toBeVisible();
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

test('six starting paths sit between the finder and the grid', async ({ page }) => {
  await page.goto('./');

  const paths = page.locator('.path');
  await expect(paths).toHaveCount(6);
  for (const path of await paths.all()) {
    await expect(path.locator('.path__step')).toHaveCount(3);
  }

  const first = paths.first();
  await expect(first.getByRole('heading', { level: 3 })).toHaveText('Newly diagnosed');
  await expect(first.getByRole('link', { name: /SokeriQuest/ })).toHaveAttribute(
    'href',
    'https://erdalbirinci.github.io/SokeriQuest/',
  );

  const pregnancy = page.locator('#path-pregnancy');
  await expect(pregnancy.getByRole('heading', { level: 3 })).toHaveText('Pregnancy, or planning one');
  await expect(pregnancy.getByRole('link', { name: /SokeriPregnant/ })).toHaveAttribute(
    'href',
    'https://erdalbirinci.github.io/SokeriPregnant/',
  );
  await expect(pregnancy.getByRole('link', { name: /SokeriPlate/ })).toBeVisible();

  const child = page.locator('#path-young-child');
  await expect(child.getByRole('heading', { level: 3 })).toHaveText('A young child with type 1');
  await expect(child.getByRole('link', { name: /Sokeri Kids/ })).toHaveAttribute(
    'href',
    'https://erdalbirinci.github.io/SokeriKids/',
  );
  await expect(child.getByRole('link', { name: /SokeriShield/ })).toBeVisible();

  await expect(page.locator('.paths__note')).toContainText('not medical advice');

  const finder = await page.locator('#finder').boundingBox();
  const section = await page.locator('#paths').boundingBox();
  const grid = await page.locator('#projects').boundingBox();
  expect(finder.y).toBeLessThan(section.y);
  expect(section.y).toBeLessThan(grid.y);
});

test('the finder suggests the pregnancy and young-child tools', async ({ page }) => {
  await page.goto('./');
  const finder = page.locator('#finder');

  await finder.getByRole('button', { name: 'During pregnancy, before a check' }).click();
  await finder.getByRole('button', { name: "Show my glucose against my team's range" }).click();
  await finder.getByRole('button', { name: 'Install it like an app' }).click();
  await expect(finder.locator('.finder__result-name')).toHaveText('SokeriPregnant');
  await expect(page).toHaveURL(/find=7\.8\.2/);

  await finder.getByRole('button', { name: 'Start over' }).click();
  await finder.getByRole('button', { name: 'A quiet afternoon with a young child' }).click();
  await finder.getByRole('button', { name: 'Help a young child talk about type 1' }).click();
  await finder.getByRole('button', { name: 'Anything that works offline' }).click();
  await expect(finder.locator('.finder__result-name')).toHaveText('Sokeri Kids');
  await expect(page).toHaveURL(/find=8\.9\.3/);

  // The shared code carries positions, so the same link opens the same result in Turkish.
  await page.goto('./tr/?find=8.9.3');
  await expect(finder.locator('.finder__result-name')).toHaveText('Sokeri Kids');
  await expect(finder.locator('.finder__reasons')).toContainText('Küçük bir çocukla sakin bir öğleden sonra');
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
  // The Turkish page shows the same nineteen tools, with their Turkish copy.
  await expect(page.locator('.projects__grid .card')).toHaveCount(TOOL_COUNT);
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
    await expect(page.locator('.projects__grid .card')).toHaveCount(TOOL_COUNT);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  }

  // And the switch goes back to English rather than a translated address.
  await page.locator('.nav__actions .lang select').selectOption('en');
  await expect(page).toHaveURL(/\/SokeriLabs\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Small tools');
});

// One language on the wire: the entry bundle carries English, and the page
// fetches the chunk for the language it is reading. A visitor on /es/ must not
// pay for the German, French or Portuguese words.
test('a Spanish page downloads the Spanish words and no other language', async ({ page }) => {
  const scripts = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.endsWith('.js')) scripts.push(url.split('/').pop())
  })

  await page.goto('./es/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Herramientas pequeñas')

  const chunks = scripts.filter((name) => /^(?:tr|es|de|fr|pt)-/.test(name))
  expect(chunks).toHaveLength(1)
  expect(chunks[0]).toMatch(/^es-/)
})

// The words arrive in a second file, so the first paint must not be an empty
// box: the page ships a mark that paints with the HTML and leaves when the
// dictionary is here. With JavaScript off the mark is all there is, which is
// exactly the frame a slow connection sees.
test('a page paints a mark before its language arrives', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('./es/')

  await expect(page.locator('.boot')).toBeVisible()
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(background).not.toBe('rgba(0, 0, 0, 0)')

  await context.close()
})

test.describe('with the service worker blocked', () => {
  test.use({ serviceWorkers: 'block' });

  // The worker installs its shell in the background, and those requests would
  // land inside the window this test counts. Blocking the worker leaves only
  // what the page itself asks for.
  test('the device check answers from the browser, not the network', async ({ page }) => {
    const requests = [];
    page.on('request', (request) => requests.push(request.url()));

    await page.goto('./');
    const button = page.getByRole('button', { name: 'Check this device' });
    await button.focus();
    await page.waitForLoadState('networkidle');
    // The reveal observer and the lazy screenshots keep the page busy for a
    // moment after the first idle. Those requests belong to the page, not to the
    // device check, so the count is taken once the page has gone quiet.
    await page.waitForTimeout(800);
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
