import { test, expect } from '@playwright/test';

test('rendered Markdown does not leak react-markdown internals into the DOM', async ({ page }) => {
  await page.goto('/blog/2026-02-21-building-my-agentic-coding-workflow');
  const article = page.locator('article');

  // The components that receive react-markdown's `node` prop.
  await expect(article.locator('li').first()).toBeVisible();
  await expect(article.locator('code').first()).toBeVisible();

  expect(await article.innerHTML()).not.toContain('[object Object]');
  await expect(article.locator('[node]')).toHaveCount(0);
});
