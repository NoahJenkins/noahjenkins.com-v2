import { test, expect } from '@playwright/test';

test('rendered Markdown contains elements, and no leftovers of the renderer', async ({ page }) => {
  await page.goto('/blog/2026-02-21-building-my-agentic-coding-workflow');
  const article = page.locator('article');

  await expect(article.locator('li').first()).toBeVisible();
  await expect(article.locator('code').first()).toBeVisible();

  expect(await article.innerHTML()).not.toContain('[object Object]');
  await expect(article).not.toContainText('**');
  await expect(article).not.toContainText('](');
});
