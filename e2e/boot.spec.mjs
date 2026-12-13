import { expect, test } from '@playwright/test';

/**
 * A deploy renames the hashed bundle, and GitHub Pages lets a browser keep the
 * old HTML for ten minutes. A visitor who reloads inside that window gets the
 * old HTML, asks for a bundle the new deploy has removed, and sees a blank page
 * with no error to report — the hub was reported "not working" twice for this
 * reason. The guard in index.html reloads once; this proves the visitor lands on
 * the page instead of an empty document.
 */
test.describe('with a bundle that a new deploy removed', () => {
  test.use({ serviceWorkers: 'block' });

  test('the page reloads into the current build', async ({ page, context }) => {
    let stale = true;
    await context.route('**/SokeriLabs/', async (route) => {
      if (!stale) return route.continue();
      stale = false;
      const response = await route.fetch();
      const body = (await response.text()).replace(/index-[A-Za-z0-9_-]+\.js/, 'index-GONE.js');
      await route.fulfill({ response, body });
    });

    await page.goto('./');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Small tools');
    expect(new URL(page.url()).searchParams.has('boot')).toBe(false);
  });
});
