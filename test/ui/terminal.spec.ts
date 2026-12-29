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

  // Clearing starts again at the newest command.
  await input.press('ArrowUp');
  await input.press('ArrowUp');
  await input.fill('clear');
  await input.press('Enter');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('two');
});

test('the terminal and its answers fit on the screen', { tag: '@phone' }, async ({ page }) => {
  const terminal = page.locator('main');
  const input = terminal.getByRole('textbox');
  await input.fill('about');
  await input.press('Enter');
  await expect(terminal).toContainText('Always learning, always building, always creating.');
  for (const part of [page.locator('html'), page.locator('[data-terminal-body]')]) {
    expect(await part.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  }
});

test('the prompt stays on one line and the cursor follows the text', { tag: '@phone' }, async ({ page }) => {
  const line = page.locator('main [data-terminal-line]');
  const input = line.getByRole('textbox');
  // Both at once: the line moves down while the welcome text is typed.
  const measure = () =>
    line.evaluate((element) => {
      const [prompt, cursor] = [...element.querySelectorAll('span')].map((span) => span.getBoundingClientRect());
      return { height: prompt!.height, below: cursor!.top - prompt!.top, gap: (cursor!.left - prompt!.right) / cursor!.width };
    });
  const empty = await measure();
  expect(empty.height).toBeLessThan(25);
  expect(empty.below).toBeCloseTo(0, 0);
  expect(empty.gap).toBeCloseTo(1, 0);

  await input.pressSequentially('about');
  expect(await measure()).toEqual({ ...empty, gap: expect.closeTo(6, 0) });

  // Sending the command and choosing one with the arrow keys move the cursor too.
  await input.press('Enter');
  await input.click();
  expect((await measure()).gap).toBeCloseTo(1, 0);
  await input.press('ArrowUp');
  expect((await measure()).gap).toBeCloseTo(6, 0);
});

test('the close button removes the terminal', async ({ page }) => {
  await page.locator('main').getByRole('button', { name: 'Close terminal' }).click();
  await expect(page.locator('main [data-terminal]')).toHaveCount(0);
});
