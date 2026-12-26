import { test, expect } from '@playwright/test';
import { standInForAnalytics } from './analytics';

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await page.route(/tile\.openstreetmap/, (route) => route.abort());
	await page.addInitScript(() => {
		const log: string[] = [];
		Object.defineProperty(navigator, 'geolocation', {
			value: {
				getCurrentPosition() {
					log.push('once');
				},
				watchPosition(found: PositionCallback, fail: PositionErrorCallback) {
					log.push('watch');
					window.addEventListener('deny', () => fail({ code: 1 } as GeolocationPositionError), {
						once: true
					});
					window.addEventListener('report', () =>
						found({
							coords: { latitude: 51.5, longitude: -0.12, accuracy: 25 },
							timestamp: 1
						} as GeolocationPosition)
					);
					return 0;
				},
				clearWatch(id: number) {
					log.push('clear ' + id);
				}
			}
		});
		Object.assign(window, { log });
	});
	await page.goto('/maps/location', { waitUntil: 'networkidle' });
});
test('choosing a meeting point needs no location permission', async ({ page }) => {
	const map = page.locator('.map-locate-container');
	await map.locator('.leaflet-container').focus();
	await page.keyboard.press('ArrowRight');
	await map.getByRole('button', { name: 'Use map centre' }).click();
	await expect(map.getByRole('status')).toContainText('Chosen point');
	await expect(map.locator('.leaflet-marker-icon')).toHaveCount(1);
	expect(await page.evaluate(() => Reflect.get(window, 'log'))).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
		await page.evaluate(() => innerWidth)
	);
});
test('denied tracking stops and leaves a manual choice', async ({ page }) => {
	await page.getByRole('tab', { name: 'Watch position' }).click();
	const map = page.locator('.map-locate-container');
	await expect(map.locator('.leaflet-container')).toBeVisible();
	expect(await page.evaluate(() => Reflect.get(window, 'log'))).toEqual([]);
	await map.getByRole('button', { name: 'Start tracking' }).click();
	await page.evaluate(() => window.dispatchEvent(new Event('deny')));
	await expect(map.getByRole('alert')).toContainText('denied');
	await map.getByRole('button', { name: 'Use map centre' }).click();
	await expect(map.getByRole('status')).toContainText('Chosen point');
	await expect(map.getByRole('alert')).toHaveCount(0);
	expect(await page.evaluate(() => Reflect.get(window, 'log'))).toEqual(['watch', 'clear 0']);
});
test('stopping preserves the last reading and ignores late callbacks', async ({ page }) => {
	await page.getByRole('tab', { name: 'Watch position' }).click();
	const map = page.locator('.map-locate-container');
	await expect(map.locator('.leaflet-container')).toBeVisible();
	await map.getByRole('button', { name: 'Start tracking' }).click();
	await page.evaluate(() => window.dispatchEvent(new Event('report')));
	await expect(map.getByRole('status')).toContainText('±25m');
	await expect(map.locator('.accuracy-circle')).toHaveCount(1);
	await map.getByRole('button', { name: 'Stop tracking' }).click();
	await page.evaluate(() => window.dispatchEvent(new Event('report')));
	await expect(page.getByText('Readings this visit · 1')).toBeVisible();
	await expect(map.getByRole('status')).toContainText('Tracking off');
	await expect(map.locator('.leaflet-marker-icon')).toHaveCount(1);
	expect(await page.evaluate(() => Reflect.get(window, 'log'))).toEqual(['watch', 'clear 0']);
});

test('Find keeps keyboard focus while waiting', async ({ page }) => {
	const button = page.getByRole('button', { name: 'Find my location' });
	await button.press('Enter');
	await expect(page.getByRole('button', { name: /Finding your location/ })).toBeFocused({ timeout: 800 });
	await page.keyboard.press('Enter');
	expect(await page.evaluate(() => Reflect.get(window, 'log'))).toEqual(['once']);
});

test('Start and Stop share keyboard focus', async ({ page }) => {
	await page.getByRole('tab', { name: 'Watch position' }).click();
	await page.getByRole('button', { name: 'Start tracking' }).press('Enter');
	await expect(page.getByRole('button', { name: 'Stop tracking' })).toBeFocused({ timeout: 800 });
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Start tracking' })).toBeFocused();
});
