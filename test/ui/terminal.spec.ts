import { test, expect } from '@playwright/test';

// What each command answers is tested in test/lib/commands.test.ts, and the
// parts that both terminals share in terminal-dialog.spec.ts.
test.beforeEach(async ({ page }) => {
  await page.goto('/terminal');
});

test('the terminal page welcomes, answers and clears', async ({ page }) => {
  const terminal = page.locator('main');
  const input = terminal.getByRole('textbox');
  await expect(terminal).toContainText('Welcome to Noah Jenkins Interactive Resume Terminal');
  await expect(terminal).toContainText("Type 'help' to see available commands.");
  await expect(input).toBeFocused();

  await input.fill('whoami');
  await input.press('Enter');
  await expect(terminal).toContainText('Current session: Interactive Resume Terminal');

  await input.fill('clear');
  await input.press('Enter');
  await expect(terminal).not.toContainText('Current session');
  await expect(terminal).not.toContainText('Welcome');
});

test('the arrow keys walk through the command history', async ({ page }) => {
  const input = page.locator('main').getByRole('textbox');
  for (const command of ['one', 'two']) {
    await input.fill(command);
    await input.press('Enter');
  }

  // Waits until the answer is complete: the input is hidden until then.
  await input.click();
  await input.press('ArrowUp');
  await expect(input).toHaveValue('two');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('one');
  await input.press('ArrowDown');
  await expect(input).toHaveValue('two');
  await input.press('ArrowDown');
  await expect(input).toHaveValue('');
});

test('the close button removes the terminal', async ({ page }) => {
  await page.locator('main').getByRole('button', { name: 'Close terminal' }).click();
  await expect(page.locator('main [data-terminal]')).toHaveCount(0);
});
