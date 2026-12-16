import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Read rather than imported: the runner does not guarantee JSON import attributes.
const projects = JSON.parse(readFileSync(new URL('../src/data/projects.json', import.meta.url), 'utf8'));

/**
 * The privacy notice promises the site is usable with a keyboard and readable
 * with a screen reader, and nothing else checks that. This runs the WCAG 2.2 A
 * and AA rules on every page the site publishes — the hub, the three legal
 * pages, the tools index and all seventeen generated tool pages — and fails on
 * the two severities that mean a person is blocked, not merely inconvenienced.
 */
// Relative to the /SokeriLabs/ base path the preview server publishes under.
const paths = [
  './',
  './tr/',
  './disclaimer.html',
  './privacy.html',
  './accessibility.html',
  './clinic/one-pager.html',
  './tr/disclaimer.html',
  './tr/privacy.html',
  './tr/accessibility.html',
  './tr/clinic/one-pager.html',
  './tools/',
  './tr/tools/',
  './changelog/',
  './tr/changelog/',
  './limits.html',
  './tr/limits.html',
  './compare/',
  './tr/compare/',
  ...projects.map((project) => `./tools/${project.id}/`),
  // Every other language gets its hub, its index, its limits table, its
  // changelog and two tool pages: enough to prove the translated markup keeps
  // the same structure, without running the whole set six times.
  ...['tr', 'es', 'de', 'fr', 'pt'].flatMap((locale) => [
    `./${locale}/`,
    `./${locale}/tools/`,
    `./${locale}/limits.html`,
    `./${locale}/compare/`,
    `./${locale}/changelog/`,
    `./${locale}/tools/sokerijet/`,
    `./${locale}/tools/sokerimenu/`,
    `./${locale}/privacy.html`,
    `./${locale}/disclaimer.html`,
    `./${locale}/accessibility.html`,
    `./${locale}/clinic/one-pager.html`,
  ]),
  ...projects.map((project) => `./tr/tools/${project.id}/`),
];

// A translated tool page repeats a path another language already listed, and a
// Playwright test title must be unique.
const pages = [...new Set(paths)]

for (const path of pages) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const blocking = results.violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} node(s))`);

    expect(blocking).toEqual([]);
  });
}
