import { expect, test } from '@playwright/test';

test('the waveform shows the shape of the song before anyone presses play', async ({ page }) => {
	await page.goto('/waveformseekbar', { waitUntil: 'networkidle' });
	const bars = page.locator('.waveform-seek .bar');
	await expect
		.poll(() => bars.evaluateAll((all) => new Set(all.map((bar) => (bar as HTMLElement).style.height)).size))
		.toBeGreaterThan(10);
});

test('clicking three quarters of the way along jumps there', async ({ page }) => {
	await page.goto('/waveformseekbar', { waitUntil: 'networkidle' });
	const slider = page.getByRole('slider', { name: 'Seek audio' });
	await slider.scrollIntoViewIfNeeded();
	const box = (await slider.boundingBox())!;
	await slider.click({ position: { x: box.width * 0.75, y: box.height / 2 } });
	const share = () => page.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime / a.duration);
	await expect.poll(share).toBeGreaterThan(0.7);
	expect(await share()).toBeLessThan(0.8);
});

test('a tune that fails to load does not keep the last tune\'s shape', async ({ page }) => {
	await page.goto('/waveformseekbar', { waitUntil: 'networkidle' });
	const distinct = () =>
		page.locator('.waveform-seek .bar').evaluateAll((bars) => new Set(bars.map((bar) => (bar as HTMLElement).style.height)).size);
	await expect.poll(distinct).toBeGreaterThan(10);
	await page.locator('audio').evaluate((audio: HTMLAudioElement) => (audio.src = '/audio/no-such-tune.mp3'));
	await expect(page.getByRole('alert')).toBeVisible();
	await expect.poll(distinct).toBe(1);
});

test('the good bit can be jumped to, twice over', async ({ page }) => {
	await page.goto('/waveformseekbar', { waitUntil: 'networkidle' });
	const now = () => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime);
	await page.getByRole('button', { name: 'The good bit', exact: true }).click();
	const first = await now();
	expect(first).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'The good bit again' }).click();
	expect(await now()).toBeGreaterThan(first);
});
