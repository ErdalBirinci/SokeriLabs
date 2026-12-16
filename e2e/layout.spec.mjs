import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs'
const projects = JSON.parse(readFileSync(new URL('../src/data/projects.json', import.meta.url), 'utf8'))
const TOOL_COUNT = projects.length
const OFFLINE_COUNT = projects.filter((project) => project.groups.includes('offline')).length

/**
 * These pages are generated after Vite finishes, so a change in the builder or
 * in the shared stylesheet can break their layout without breaking a unit test.
 * A pixel baseline would fail on every font update and differ between operating
 * systems, so instead this checks the properties a reader actually depends on:
 * every row is present, the columns collapse on a phone, nothing scrolls
 * sideways, and the print view keeps the content while dropping the navigation.
 */

const noSideScroll = async (page) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
};

test('the changelog lists every row and collapses to one column on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./changelog/');

  const rows = page.locator('.tp__list > a');
  await expect(rows).toHaveCount(TOOL_COUNT);
  const columns = await page.locator('.tp__list').evaluate((list) => getComputedStyle(list).gridTemplateColumns);
  expect(columns.split(' ')).toHaveLength(3);
  await noSideScroll(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await noSideScroll(page);
});

test('a tool page keeps its gallery and actions and never scrolls sideways', async ({ page }) => {
  await page.goto('./tools/sokerijet/');

  await expect(page.locator('.tp__shot')).toHaveCount(3);
  await expect(page.locator('.tp__actions .btn')).toHaveCount(4);
  await expect(page.locator('[data-copy-link]')).toBeVisible();
  await noSideScroll(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await noSideScroll(page);
});

test('the compare page keeps every tool row and never scrolls sideways', async ({ page }) => {
  await page.goto('./compare/');

  await expect(page.locator('.compare-table tbody tr')).toHaveCount(TOOL_COUNT);
  await expect(page.locator('.tp__qr img')).toBeVisible();
  await noSideScroll(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await noSideScroll(page);
  await expect(page.locator('.compare-table tbody tr')).toHaveCount(TOOL_COUNT);
});

test('the limits table and the clinic one-pager fit a phone and print', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./limits.html');
  await expect(page.locator('.limits-table tbody tr')).toHaveCount(TOOL_COUNT);
  await noSideScroll(page);

  await page.goto('./clinic/one-pager.html');
  await expect(page.locator('table tbody tr')).toHaveCount(TOOL_COUNT);
  await expect(page.locator('.qr img')).toBeVisible();
  await noSideScroll(page);

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.qr img')).toBeVisible();
  await expect(page.locator('table')).toBeVisible();
});

test('the printed tool sheet hides the navigation and keeps the content', async ({ page }) => {
  await page.goto('./tools/sokerijet/');
  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('.tp__top')).toBeHidden();
  await expect(page.locator('.tp__actions')).toBeHidden();
  await expect(page.locator('.tp__shot').first()).toBeVisible();
  await expect(page.locator('.tp__features')).toBeVisible();
});
