import fs from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { generateCode } from '../../src/lib/gradient.ts';

test.beforeEach(async ({ page }) => {
  await page.goto('/tools/css-generator');
});

const code = (page: Page) => page.locator('[data-code]');
const property = (page: Page) => page.locator('[data-gradient]').first();

test('the controls change the preview and the code', async ({ page }) => {
  await expect(property(page)).toHaveText('linear-gradient(90deg, #fecb3e 0%, #ffb43f 100%)');

  await page.getByRole('button', { name: 'Conic' }).click();
  await page.locator('#gradient-angle').fill('45');
  await expect(property(page)).toHaveText('conic-gradient(from 45deg, #fecb3e 0%, #ffb43f 100%)');
  await expect(code(page)).toContainText('background: conic-gradient(from 45deg');
  await expect(page.locator('[data-preview] > div')).toHaveAttribute('style', /conic-gradient\(from 45deg/);

  await page.getByRole('button', { name: 'Radial' }).click();
  await expect(page.locator('#gradient-angle')).toBeHidden();
  await expect(property(page)).toHaveText('radial-gradient(circle, #fecb3e 0%, #ffb43f 100%)');

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(property(page)).toHaveText('linear-gradient(90deg, #fecb3e 0%, #ffb43f 100%)');
});

test('color stops can be added, typed, sorted and removed', async ({ page }) => {
  const rows = page.locator('[data-stop]');
  await expect(rows.getByRole('button', { name: 'Remove color' }).first()).toBeHidden();
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(rows).toHaveCount(3);

  // The row moves to its new place while the field is in use, and keeps focus.
  const position = rows.nth(2).getByLabel('Position in percent');
  await position.click();
  await position.press('ControlOrMeta+a');
  await page.keyboard.type('50');
  await expect(property(page)).toHaveText('linear-gradient(90deg, #fecb3e 0%, #ffffff 50%, #ffb43f 100%)');
  await expect(rows.nth(1).getByLabel('Position in percent')).toBeFocused();

  const color = rows.nth(1).getByLabel('Color value');
  await color.fill('#123456');
  await expect(rows.nth(1).getByLabel('Pick a color')).toHaveValue('#123456');
  await expect(property(page)).toHaveText('linear-gradient(90deg, #fecb3e 0%, #123456 50%, #ffb43f 100%)');

  await rows.nth(1).getByRole('button', { name: 'Remove color' }).click();
  await expect(rows).toHaveCount(2);
  await expect(property(page)).toHaveText('linear-gradient(90deg, #fecb3e 0%, #ffb43f 100%)');
});

test('presets, preview modes and code formats', async ({ page }) => {
  await page.getByRole('button', { name: 'Preset 2' }).click();
  await expect(property(page)).toHaveText('linear-gradient(135deg, #667eea 0%, #764ba2 100%)');
  for (const [mode, name] of [['Text', 'text'], ['Button', 'button'], ['Background', 'box']] as const) {
    await page.locator('[data-mode]', { hasText: mode }).click();
    await expect(page.locator('[data-mode-name]')).toHaveText(name);
  }
  // Exact text: the build must not touch comments or blank lines inside the generated code.
  const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  for (const [name, format] of [['SCSS', 'scss'], ['Tailwind', 'tailwind'], ['CSS', 'css']] as const) {
    await page.getByRole('button', { name, exact: true }).click();
    expect(await code(page).textContent()).toBe(generateCode(format, gradient));
  }
});

test('the code can be copied', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  else {
    // Only Chromium lets a test read the clipboard.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async (text) => void ((window as unknown as { copied: string }).copied = text);
      navigator.clipboard.readText = async () => (window as unknown as { copied: string }).copied;
    });
  }
  const copied = () => page.evaluate(() => navigator.clipboard.readText());

  await page.locator('[data-action="copy"]').click();
  await expect(page.locator('[data-action="copy"]')).toHaveText('Copied!');
  expect(await copied()).toBe(await code(page).textContent());
  await expect(page.locator('[data-action="copy"]')).toHaveText('Copy', { timeout: 4000 });

  await page.getByRole('button', { name: 'Copy Property' }).click();
  await expect.poll(copied).toBe('background: linear-gradient(90deg, #fecb3e 0%, #ffb43f 100%);');
});

test('the code can be downloaded', async ({ page }) => {
  await page.getByRole('button', { name: 'SCSS' }).click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^gradient-\d+\.scss$/);
  expect(fs.readFileSync(await download.path(), 'utf8')).toBe(await code(page).textContent());
});
