import { expect, test } from '@playwright/test';
import { standInForAnalytics } from './analytics';

// Pins and shadows are pictures from the leaflet package. A wrong address still
// leaves an <img> on the map, so check that each picture really arrived.
test('map pins and their shadows load', async ({ page }) => {
	await standInForAnalytics(page);
	await page.route(/tile\.openstreetmap/, (request) => request.abort());
	await page.goto('/maps', { waitUntil: 'networkidle' });
	await page.getByRole('tab', { name: 'MapMarkers' }).click();
	const narrowest = (selector: string) =>
		page
			.locator(selector)
			.evaluateAll((all) =>
				// No pictures at all counts as 0. Math.min() of nothing is Infinity.
				all.length ? Math.min(...all.map((img) => (img as HTMLImageElement).naturalWidth)) : 0
			);

	await expect(page.locator('.leaflet-marker-icon').first()).toBeAttached();
	await expect.poll(() => narrowest('img.leaflet-marker-icon')).toBeGreaterThan(0);
	await expect.poll(() => narrowest('.leaflet-marker-shadow')).toBeGreaterThan(0);
});

// Leaflet itself only notices when the window changes size.
for (const tab of ['MapBasic', 'MapSearch', 'MapMarkers']) {
	test(`${tab} fills the space when it grows`, async ({ page }) => {
		await standInForAnalytics(page);
		await page.setViewportSize({ width: 1000, height: 800 });
		await page.route(/tile\.openstreetmap/, (request) => request.abort());
		await page.goto('/maps', { waitUntil: 'networkidle' });
		// Start each map in a narrow space, by leaving its tab and coming back.
		await page.getByRole('tab', { name: 'Minimap' }).click();
		const stage = page.locator('.map-stage');
		await stage.evaluate((el) => (el.style.width = '200px'));
		await page.getByRole('tab', { name: tab }).click();
		await expect(stage.locator('.leaflet-tile').first()).toBeAttached();

		await stage.evaluate((el) => (el.style.width = '800px'));
		// How far the map's pictures reach past its right edge.
		await expect
			.poll(() =>
				stage.locator('.leaflet-container').evaluate((map) => {
					const tiles = [...map.querySelectorAll('.leaflet-tile')];
					const reach = Math.max(...tiles.map((tile) => tile.getBoundingClientRect().right));
					return reach - map.getBoundingClientRect().right;
				})
			)
			.toBeGreaterThanOrEqual(0);
	});
}

for (const theme of ['light', 'dark'] as const) {
	test(`small maps keep the credit visible and keyboard reachable in ${theme}`, async ({ page, browserName }) => {
		await standInForAnalytics(page);
		await page.setViewportSize({ width: 320, height: 844 });
		await page.route(/tile\.openstreetmap/, request => request.abort());
		await page.goto('/maps', { waitUntil: 'networkidle' });
		const stage = page.locator('.map-stage');
		await stage.evaluate((el, mode) => el.setAttribute('data-theme', mode), theme);
		for (const name of ['Mobile 9:16', 'Minimap']) {
			await page.getByRole('tab', { name }).click();
			const credit = stage.locator('.leaflet-control-attribution');
			await expect(credit).toContainText('OpenStreetMap contributors');
			await stage.scrollIntoViewIfNeeded();
			await expect(credit).toBeInViewport({ ratio: 0.99 });
			const link = credit.getByRole('link', { name: 'OpenStreetMap' });
			await expect(link).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
			await stage.locator('.leaflet-container').focus();
			// WebKit uses Option+Tab to include links in keyboard navigation.
			for (let i = 0; i < 5; i++) {
				await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
				if (await link.evaluate(el => el === document.activeElement)) break;
			}
			await expect(link).toBeFocused();
		}
	});
}

test('Maps and Location are two tabs, and the old /location address lands on the second', async ({ page }) => {
	await standInForAnalytics(page);
	await page.route(/tile\.openstreetmap|project-osrm/, (request) => request.abort());
	await page.goto('/location', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/\/maps\/location$/);
	const strip = page.getByRole('navigation', { name: 'Maps and Location' });
	await expect(strip.getByRole('link', { name: 'Location' })).toHaveAttribute('aria-current', 'page');
	await expect(strip.getByRole('link', { name: 'Maps' })).not.toHaveAttribute('aria-current', 'page');
	for (const link of await strip.getByRole('link').all()) {
		expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}

	await strip.getByRole('link', { name: 'Maps' }).click();
	await expect(page).toHaveURL(/\/maps$/);
	await expect(strip.getByRole('link', { name: 'Maps' })).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('heading', { level: 1 })).toContainText(/maps/i);
});
