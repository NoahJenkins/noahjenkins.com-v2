import { test, expect, type Page } from '@playwright/test';

// The players slide into place on scroll. On a busy computer a click lands where the button was.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const player = (page: Page) => page.locator('[data-player]').first();
const waveform = (page: Page) => player(page).getByRole('slider', { name: /^Position in/ });
const seconds = async (page: Page) => Number(await waveform(page).getAttribute('aria-valuenow'));

test('nothing is downloaded before the first play', { tag: '@engines' }, async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/voices', { waitUntil: 'networkidle' });
  expect(requests.filter((url) => url.includes('/assets/audio/'))).toEqual([]);
});

test.describe('Playback', { tag: '@engines' }, () => {
  test.beforeEach(async ({ page, browserName }) => {
    // Playwright's WebKit build has no MP3 support on every system.
    test.skip(browserName === 'webkit' && process.platform === 'linux', 'needs an MP3 decoder');
    // Firefox stops with OnMediaSinkAudioError. It still runs these tests on a computer with sound.
    test.skip(browserName === 'firefox' && !!process.env['CI'], 'the CI container has no sound output');
    await page.goto('/voices');
  });

  test('plays, pauses, skips and draws the waveform', async ({ page }) => {
    await player(page).getByRole('button', { name: 'Play Commercial Voice Demo' }).click();
    const pause = player(page).getByRole('button', { name: 'Pause Commercial Voice Demo' });
    await expect(pause).toBeVisible();
    await expect(player(page).locator('[data-duration]')).toHaveText(/^\d:\d\d$/);
    await expect(player(page).locator('[data-loading]')).toBeHidden();
    await expect.poll(() => seconds(page)).toBeGreaterThan(0);

    const drawn = () =>
      waveform(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        return data.some((value) => value > 0);
      });
    await expect.poll(drawn).toBe(true);

    await pause.click();
    await expect(player(page).getByRole('button', { name: 'Play Commercial Voice Demo' })).toBeVisible();
    const paused = await seconds(page);
    await player(page).getByRole('button', { name: 'Forward 10 seconds' }).click();
    await expect.poll(() => seconds(page)).toBeGreaterThanOrEqual(paused + 9);
    await player(page).getByRole('button', { name: 'Back 10 seconds' }).click();
    await expect.poll(() => seconds(page)).toBeLessThanOrEqual(paused + 1);
  });

  test('the position follows clicks and keys', async ({ page }) => {
    await player(page).getByRole('button', { name: 'Play Commercial Voice Demo' }).click();
    await expect.poll(() => seconds(page)).toBeGreaterThan(0);
    await player(page).getByRole('button', { name: 'Pause Commercial Voice Demo' }).click();
    const length = Number(await waveform(page).getAttribute('aria-valuemax'));

    await waveform(page).click();
    await expect.poll(async () => Math.abs((await seconds(page)) - length / 2)).toBeLessThanOrEqual(1);
    await waveform(page).press('Home');
    await expect.poll(() => seconds(page)).toBe(0);
    await waveform(page).press('ArrowRight');
    await expect.poll(() => seconds(page)).toBe(5);
    await waveform(page).press('ArrowLeft');
    await expect.poll(() => seconds(page)).toBe(0);
    await expect(player(page).locator('[data-time]')).toHaveText(/^0:00 \/ \d:\d\d$/);
  });
});

test('says so when the audio cannot be loaded, and can try again', { tag: '@engines' }, async ({ page }) => {
  let requests = 0;
  await page.route('**/assets/audio/*', (route) => {
    requests++;
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('/voices');
  await player(page).getByRole('button', { name: 'Play Commercial Voice Demo' }).click();
  await expect(player(page).getByText('Unable to load audio')).toBeVisible();
  await expect(player(page).locator('[data-loading]')).toBeHidden();
  const first = requests;
  await player(page).getByRole('button', { name: 'Play Commercial Voice Demo' }).click();
  await expect.poll(() => requests).toBeGreaterThan(first);
  await expect(player(page).getByText('Unable to load audio')).toBeVisible();
});
