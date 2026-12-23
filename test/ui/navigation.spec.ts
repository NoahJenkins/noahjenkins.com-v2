import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('should navigate between main pages', async ({ page }) => {
    // Start at home page
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Noah Jenkins' })).toBeVisible();
    
    // Navigate to About page
    await page.getByRole('link', { name: 'About' }).first().click({ force: true });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/about');
    
    // Navigate to Projects page
    await page.getByRole('link', { name: 'Projects' }).first().click({ force: true });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/projects');
    
    
    // Navigate to Voices page
    await page.getByRole('link', { name: 'Voices' }).first().click({ force: true });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/voices');
    
    // Navigate to CSS Generator
    await page.getByRole('link', { name: 'CSS Generator' }).first().click({ force: true });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/tools/css-generator');
    
    // Navigate to Blog
    await page.getByRole('link', { name: 'Blog' }).first().click({ force: true });
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/blog');
  });

  test('should have responsive navigation on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    
    // Navigation should still be functional
    await expect(page.getByRole('link', { name: 'Home' }).first()).toBeVisible();
    
    // Test mobile navigation (skip terminal since it's desktop-only)
    await page.getByRole('link', { name: 'About' }).first().click({ force: true });
    await expect(page).toHaveURL('/about');
  });

  test('should have working footer links', async ({ page }) => {
    await page.goto('/');
    
    // Check social links in footer - use more specific selector
    const linkedinLink = page.getByRole('link', { name: 'LinkedIn (Noah Jenkins)' });
    await expect(linkedinLink).toBeVisible();
    await expect(linkedinLink).toHaveAttribute('href', 'https://www.linkedin.com/in/noah-jenkins/');
    
    const emailLink = page.getByRole('link', { name: 'Email Noah Jenkins' });
    await expect(emailLink).toBeVisible();
    await expect(emailLink).toHaveAttribute('href', 'mailto:noah@noahjenkins.com');
  });

  test('marks the current page', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.locator('nav [aria-current="page"]').first()).toHaveText('Projects');
  });

  test('sends unknown addresses to the 404 page', async ({ page }) => {
    const response = await page.goto('/not-a-page');
    expect(response!.status()).toBe(404);
    await expect(page.getByRole('heading', { name: '404 - Page Not Found' })).toBeVisible();
  });

  test('no page reports an error in the console', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(`${page.url()}: ${error}`));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`${page.url()}: ${message.text()}`);
    });
    // The README images come from other sites, which a test should not depend on.
    await page.route(/^https:/, (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
    for (const path of ['/', '/about', '/blog', '/projects', '/voices', '/terminal', '/tools/css-generator', '/connections']) {
      await page.goto(path);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('Mobile menu', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('opens, closes and navigates', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Toggle menu' });
    const menu = page.locator('#menu');
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await button.click();
    await expect(menu).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await button.click();
    await expect(menu).toBeHidden();

    await button.click();
    await menu.getByRole('link', { name: 'Blog' }).click();
    await expect(page).toHaveURL('/blog');
    await expect(page.locator('#menu')).toBeHidden();
  });

  test('works with the keyboard', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Toggle menu' });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(button).toBeFocused();
  });
});
