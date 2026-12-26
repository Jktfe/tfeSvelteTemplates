import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

/** Opens the demo, which searches a short list of places kept on the page. */
async function open(page: Page) {
	await standInForAnalytics(page);
	await page.route(/tile\.openstreetmap/, (request) => request.abort());
	await page.goto('/maps', { waitUntil: 'networkidle' });
	await page.getByRole('tab', { name: 'MapSearch' }).click();
	const map = page.locator('.map-search-container');
	await expect(map.locator('.leaflet-control-zoom')).toBeVisible();
	return { map, box: map.getByRole('searchbox') };
}

test('a place can be found with the keyboard alone', async ({ page }) => {
	const { map, box } = await open(page);
	await box.focus();
	await page.keyboard.type('London');
	await page.keyboard.press('Enter');
	await expect(map.getByRole('status')).toHaveText('6 places found');

	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await expect(map.getByRole('button', { name: /Ontario/ })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(map.locator('.leaflet-popup-content')).toHaveText('London');
	await expect(map.getByRole('list', { name: 'Places found' })).toHaveCount(0);
	await expect(box).toBeFocused();
	await expect(box).toHaveValue('London');
});

test('every place can be reached on a short map with large text', async ({ page }) => {
	const { map, box } = await open(page);
	await map.evaluate((el) => (el.style.height = '260px'));
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await box.fill('London');
	await box.press('Enter');
	const last = map.getByRole('button', { name: /Londonderry/ });
	await expect(last).toBeAttached();
	const [outer, inner] = [(await map.boundingBox())!, (await map.locator('.answers').boundingBox())!];
	expect(inner.height).toBeGreaterThan(80);
	// Room for words, not one letter to a line.
	expect((await last.locator('.name').boundingBox())!.width).toBeGreaterThan(150);
	expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height);
	expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
	// Each place is taller than the list here, so aim for its name. A plain click
	// also fails if the map's own buttons cover it.
	await last.locator('.name').click();
	await expect(map.locator('.leaflet-popup-content')).toHaveText('Londonderry');
});

test('the name of each place can be read on a very short map', async ({ page }) => {
	const { map, box } = await open(page);
	await map.evaluate((el) => (el.style.height = '180px'));
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await box.fill('London');
	await box.press('Enter');
	await expect(map.getByRole('status')).toHaveText('6 places found');

	for (let i = 0; i < 6; i++) {
		await page.keyboard.press('ArrowDown');
		// The first line of the name, against the part of the list you can see.
		await expect
			.poll(() =>
				map.locator('.answers').evaluate((list) => {
					const name = document.activeElement!.querySelector('.name')!;
					const line = parseFloat(getComputedStyle(name).fontSize);
					const top = name.getBoundingClientRect().top - list.getBoundingClientRect().top;
					return top >= 0 && top + line <= list.clientHeight;
				})
			)
			.toBe(true);
	}
});

test('leaving during a zoom releases the search map cleanly', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	const { map } = await open(page);
	await map.locator('.leaflet-control-zoom-in').click();
	await page.getByRole('tab', { name: 'MapBasic' }).click();
	// Leaflet 1.9 completes its zoom after 250ms, even if the old map is gone.
	await page.waitForTimeout(350);
	expect(errors).toEqual([]);
	await expect(page.locator('.leaflet-container')).toHaveCount(1);
});
