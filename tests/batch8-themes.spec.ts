import { expect, test } from '@playwright/test';
import { standInForAnalytics } from './analytics';

const examples = [
	['breadcrumbs', '.breadcrumbs', 'color'],
	['animatedbeam', '.abd > :not([data-theme]) .animated-beam', 'color'], // the first one is always at night
	['toastnotification', '.toast-item', 'backgroundColor'],
	['cardstack', '.database-status', 'color'],
	['auth', '.auth-status', 'color'],
	['auth', '.page-title', 'color'],
	['auth/sign-in', '.auth-card', 'backgroundColor'],
	['auth/sign-up', '.auth-card', 'backgroundColor'],
	['maps/location', '.map-locate-container .leaflet-container', 'backgroundColor'],
	['maps/location', '.map-routing-container', 'backgroundColor'],
	['maps', '.map-basic-container', 'backgroundColor'],
	['maps', '.map-search-container', 'backgroundColor'],
	['maps', '.map-markers-container', 'backgroundColor']
] as const;

const mapTabs: Record<string, string> = {
	'.map-search-container': 'MapSearch',
	'.map-markers-container': 'MapMarkers',
	'.map-routing-container': 'Routing'
};

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows the page, section and system theme`, async ({ page }) => {
		await standInForAnalytics(page);
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.route(/openstreetmap|project-osrm/, (request) => request.abort());
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		if (route === 'toastnotification') {
			await page.getByRole('button', { name: 'Smoke alarm' }).click(); // An error waits until it's closed.
		}
		if (mapTabs[selector]) {
			await page.getByRole('tab', { name: mapTabs[selector] }).click();
		}
		const target = page.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const html = page.locator('html');
		const section = page.locator('.app');
		const light = await colour();

		await html.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();
		await section.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await expect.poll(colour).toBe(light);
		await html.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await section.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).toBe(dark);

		await section.evaluate((el) => el.removeAttribute('data-theme'));
		await html.evaluate((el) => el.removeAttribute('data-theme'));
		await expect.poll(colour).toBe(light);
		await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
		await expect.poll(colour).toBe(dark);
	});
}

test('the accuracy circle on the map changes colour with the theme', async ({ page, context }) => {
	await standInForAnalytics(page);
	await page.route(/openstreetmap|project-osrm/, (request) => request.abort());
	await context.grantPermissions(['geolocation']);
	await context.setGeolocation({ latitude: 51.5, longitude: -0.1, accuracy: 60 });
	await page.goto('/maps/location', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Find my location' }).first().click();

	const circle = page.locator('.accuracy-circle').first();
	const html = page.locator('html');
	await html.evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect(circle).toHaveCSS('stroke', 'rgb(20, 84, 176)');
	await html.evaluate((el) => el.setAttribute('data-theme', 'dark'));
	await expect(circle).toHaveCSS('stroke', 'rgb(115, 186, 255)');
	await expect(circle).toHaveCSS('fill', 'rgb(115, 186, 255)');
});
