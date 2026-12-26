import { expect, test } from '@playwright/test';

// If the sound can't load, both players must say so plainly instead of
// sitting there looking alive but silent: on load, with no click needed.
for (const [route, words] of [['/audioplayer', /won’t load/], ['/waveformseekbar', /failed to load/i]] as const) {
	test(`${route} says so on load when the audio file is missing`, async ({ page }) => {
		await page.route('**/audio/*.mp3', (r) => r.fulfill({ status: 404, body: 'gone' }));
		await page.goto(route, { waitUntil: 'networkidle' });
		await expect(page.locator('[role=alert], [role=status]').filter({ hasText: words }).first()).toBeVisible();
	});
}

test('pressing Play on a missing tune raises no page error and explains', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.route('**/audio/sample-tune.mp3', (r) => r.fulfill({ status: 404, body: 'gone' }));
	await page.goto('/waveformseekbar', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /play \/ pause/i }).click();
	await expect(page.getByText(/could not be loaded/i)).toBeVisible();
	expect(errors).toEqual([]);
});

test('pressing Play on a missing tune in AudioPlayer blames the file, not autoplay', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.route('**/audio/*.mp3', (r) => r.fulfill({ status: 404, body: 'gone' }));
	await page.goto('/audioplayer', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /^play/i }).first().click();
	await expect(page.locator('.player [role=status]').first()).toHaveText(/won’t load/);
	await expect(page.getByText(/browser stopped this/i)).toHaveCount(0);
	expect(errors).toEqual([]);
});
