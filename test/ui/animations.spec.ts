import { test, expect, type Locator } from '@playwright/test';

// toBeVisible() ignores opacity, so multiply it up the ancestor chain.
const effectiveOpacity = (locator: Locator) =>
  locator.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('server-rendered text is not left hidden waiting for scripts', async ({ page }) => {
    await page.goto('/projects');
    for (const name of ['Projects', 'Web & Mobile Development', 'Have a Project in Mind?']) {
      const heading = page.getByRole('heading', { name, exact: true });
      await expect.poll(() => effectiveOpacity(heading)).toBe(1);
    }
  });
});

test('content below the fold is revealed on scroll', async ({ page }) => {
  await page.goto('/projects');
  const heading = page.getByRole('heading', { name: 'Have a Project in Mind?' });

  await expect.poll(() => effectiveOpacity(heading)).toBe(0);
  await heading.scrollIntoViewIfNeeded();
  await expect.poll(() => effectiveOpacity(heading)).toBe(1);
});
