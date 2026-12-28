import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/projects');
});

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Terminal' });

test('the shortcut opens the terminal over the page, and again closes it', { tag: '@engines' }, async ({ page }) => {
  await page.keyboard.press('Control+`');
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toContainText('Press Escape or Ctrl/Cmd+` to close terminal.');
  await expect(dialog(page).getByRole('textbox')).toBeFocused();

  await page.keyboard.press('Control+`');
  await expect(dialog(page)).toHaveCount(0);
  await page.keyboard.press('Meta+`');
  await expect(dialog(page)).toBeVisible();
});

test('commands work in it', { tag: '@engines' }, async ({ page }) => {
  await page.keyboard.press('Control+`');
  await dialog(page).getByRole('textbox').fill('whoami');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toContainText('Current session: Interactive Resume Terminal');
  await expect(dialog(page).getByRole('textbox')).toBeFocused();
});

test('typed markup is shown as text', async ({ page }) => {
  await page.keyboard.press('Control+`');
  await dialog(page).getByRole('textbox').fill('<img src=x onerror=alert(1)>');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toContainText('Command not found: <img');
  await expect(dialog(page).locator('img')).toHaveCount(0);
});

test('Escape, the close button and the backdrop close it and return focus', { tag: '@engines' }, async ({ page }) => {
  const link = page.getByRole('link', { name: 'Noah Jenkins' }).first();
  await link.focus();
  await page.keyboard.press('Control+`');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(link).toBeFocused();

  await page.keyboard.press('Control+`');
  await dialog(page).getByRole('button', { name: 'Close terminal' }).click();
  await expect(dialog(page)).toHaveCount(0);

  await page.keyboard.press('Control+`');
  await expect(dialog(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveCount(0);
});

test('focus stays inside while it is open', { tag: '@engines' }, async ({ page }) => {
  await page.keyboard.press('Control+`');
  await expect(dialog(page)).toBeVisible();
  for (let index = 0; index < 5; index++) {
    await page.keyboard.press('Tab');
    const isOutside = await page.evaluate(() => {
      const { activeElement, body } = document;
      return activeElement !== body && !activeElement!.closest('dialog');
    });
    expect(isOutside).toBe(false);
  }
});

test('it can be dragged past its edge without closing, and resized', { tag: '@engines' }, async ({ page }) => {
  await page.keyboard.press('Control+`');
  const terminal = dialog(page).locator('[data-terminal]');
  const before = (await terminal.boundingBox())!;
  await page.mouse.move(before.x + 100, before.y + 15);
  await page.mouse.down();
  await page.mouse.move(before.x + 40, before.y + 65, { steps: 4 });
  await page.mouse.up();
  const moved = (await terminal.boundingBox())!;
  expect(Math.round(moved.x - before.x)).toBe(-60);
  expect(Math.round(moved.y - before.y)).toBe(50);
  await expect(dialog(page)).toBeVisible();

  // Selecting text may end outside the terminal too. The browser reports that as a click on the backdrop.
  await page.mouse.move(moved.x + 200, moved.y + 150);
  await page.mouse.down();
  await page.mouse.move(5, 5, { steps: 4 });
  await page.mouse.up();
  await expect(dialog(page)).toBeVisible();

  const corner = (await terminal.locator('[data-terminal-resize]').boundingBox())!;
  await page.mouse.move(corner.x + 8, corner.y + 8);
  await page.mouse.down();
  await page.mouse.move(corner.x - 92, corner.y + 58, { steps: 4 });
  await page.mouse.up();
  const resized = (await terminal.boundingBox())!;
  expect(Math.round(resized.width - moved.width)).toBe(-100);
  expect(Math.round(resized.height - moved.height)).toBe(50);
  await expect(dialog(page)).toBeVisible();
});
