import { test, expect, type Locator } from '@playwright/test';

const HEADLINE = 'Cloud Engineer • Web Developer • Voice Actor';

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

  test('server-rendered text is not left hidden waiting for scripts', { tag: '@engines' }, async ({ page }) => {
    await page.goto('/projects');
    for (const name of ['Projects', 'Web & Mobile Development', 'Have a Project in Mind?']) {
      const heading = page.getByRole('heading', { name, exact: true });
      await expect.poll(() => effectiveOpacity(heading)).toBe(1);
    }
  });

  test('the headline is complete', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(HEADLINE, { exact: true })).toBeVisible();
  });

  test('the voice demos can be downloaded', async ({ page }) => {
    await page.goto('/voices');
    await expect(page.getByRole('link', { name: 'Download Commercial Voice Demo' })).toHaveAttribute('href', /\.mp3$/);
  });
});

test('content below the fold is revealed on scroll', { tag: ['@engines', '@phone'] }, async ({ page }) => {
  await page.goto('/projects');
  const heading = page.getByRole('heading', { name: 'Have a Project in Mind?' });

  await expect.poll(() => effectiveOpacity(heading)).toBe(0);
  await heading.scrollIntoViewIfNeeded();
  await expect.poll(() => effectiveOpacity(heading)).toBe(1);
});

test('the headline types itself and stays readable for screen readers', async ({ page }) => {
  await page.goto('/');
  const typed = page.locator('[data-typewriter] [aria-hidden]');
  await expect(typed).toHaveText(/^Cloud E/);
  expect((await typed.textContent())!.length).toBeLessThan(HEADLINE.length);
  await expect(page.locator('[data-typewriter] .sr-only')).toHaveText(HEADLINE);
  await expect(page.locator('[data-typewriter] > span').first()).toHaveText(HEADLINE, { timeout: 10_000 });
  await expect(typed).toHaveCount(0);
});

test.describe('With reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves and nothing is hidden', { tag: '@engines' }, async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-typewriter] > span').first()).toHaveText(HEADLINE);
    await expect(page.locator('[data-typewriter] [aria-hidden]')).toHaveCount(0);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation).length);
    expect(running).toBe(0);
    const heading = page.getByRole('heading', { name: 'Ready to Build Something Amazing?' });
    await heading.scrollIntoViewIfNeeded();
    await expect.poll(() => effectiveOpacity(heading)).toBe(1);
  });
});
