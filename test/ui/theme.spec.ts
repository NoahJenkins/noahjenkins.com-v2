import { test, expect } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const path of ['/', '/blog', '/blog/2026-02-21-building-my-agentic-coding-workflow', '/no-such-page']) {
  test(`${path} looks the same with a light and a dark system theme`, { tag: '@engines' }, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');

    // Tries again while the page still settles after loading.
    await expect(async () => {
      await page.emulateMedia({ colorScheme: 'dark' });
      const dark = await page.screenshot();
      await page.emulateMedia({ colorScheme: 'light' });
      const light = await page.screenshot();
      expect(light.equals(dark)).toBe(true);
    }).toPass({ timeout: 10_000 });
  });
}
