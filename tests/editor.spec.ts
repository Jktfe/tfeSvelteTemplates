import { test, expect, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/editor', { waitUntil: 'networkidle' });
	const opener = page.getByRole('button', { name: 'Create new card' });
	await opener.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Create a card' });
	await expect(dialog).toBeVisible();
	return { opener, dialog, heading: dialog.getByLabel('Heading') };
}

test('a card can be added, and focus goes back afterwards', async ({ page }) => {
	const { opener, dialog, heading } = await open(page);
	await expect(heading).toBeFocused();

	// Saving too early takes you to the first thing that is missing.
	await heading.fill('Slow mornings');
	await dialog.getByRole('button', { name: 'Create card' }).click();
	await expect(dialog.getByLabel('Short description')).toBeFocused();

	await dialog.getByLabel('Short description').fill('Coffee first');
	await dialog.getByLabel('Full description').fill('Then everything else.');
	await dialog.getByLabel('What the image shows').fill('A sea of cloud');
	await dialog.getByLabel('Image address').fill('not an address');
	await dialog.getByRole('button', { name: 'Create card' }).click();
	await expect(dialog.getByLabel('Image address')).toBeFocused();

	await dialog.getByLabel('Image address').fill(new URL('/favicon.ico', page.url()).href);
	await dialog.getByText('Purple').click();
	await dialog.getByRole('button', { name: 'Create card' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByRole('heading', { name: 'Slow mornings' }).first()).toBeVisible();
	await expect(opener).toBeFocused();
});

test('a click outside never loses work, and Escape closes', async ({ page }) => {
	const { opener, dialog, heading } = await open(page);
	await page.mouse.click(3, 3);
	await expect(dialog).toBeHidden();

	await opener.click();
	await heading.fill('Half finished');
	await page.mouse.click(3, 3);
	await expect(dialog).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});

for (const [width, height] of [
	[320, 568],
	[568, 320]
]) {
	test(`every field can be seen while typing, at ${width} by ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		const { dialog } = await open(page);
		await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
		const stops = dialog.locator('input:not([type=radio]), textarea, footer button');
		await dialog.locator('input[type=radio]').first().focus(); // Start somewhere else.
		for (const stop of await stops.all()) {
			await stop.focus();
			// Not just in the window: nothing else may be covering it.
			await expect
				.poll(() =>
					stop.evaluate((el) => {
						const box = el.getBoundingClientRect();
						return document.elementFromPoint(box.left + box.width / 2, box.top + 12) === el;
					})
				)
				.toBe(true);
		}
		expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
	});
}

test('the preview can be read on a small phone with very large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	const { dialog, heading } = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await heading.fill('Slow mornings in the mountains');
	const words = (await dialog.locator('.words').boundingBox())!;
	expect(words.width).toBeGreaterThan(150);
	expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
