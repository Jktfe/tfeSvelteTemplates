import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

async function open(page: Page) {
	await standInForAnalytics(page);
	await page.route(/tile\.openstreetmap/, (request) => request.abort());
	const outside: string[] = [];
	page.on('request', (request) => {
		if (/route\/v1/.test(request.url())) outside.push(request.url());
	});
	await page.goto('/maps/location', { waitUntil: 'networkidle' });
	await page.getByRole('tab', { name: 'Routing' }).click();
	const component = page.locator('.map-routing-container');
	await expect(component.locator('.route-line')).toBeAttached();
	return { component, outside, answer: component.getByRole('status') };
}

test('walking, cycling and driving each get their own time', async ({ page }) => {
	const { component, answer, outside } = await open(page);
	await expect(answer).toHaveText('31 min, 2.3 km');
	await component.getByRole('radio', { name: 'Cycle' }).check();
	await expect(answer).toHaveText('21 min, 2.7 km');
	await component.getByRole('radio', { name: 'Drive' }).check();
	await expect(answer).toHaveText('7 min, 2.5 km');
	await component.getByText('Directions').click();
	await expect(component.getByText('Bear left onto Strand')).toBeVisible();
	expect(outside).toEqual([]);
});

test('A and B can be placed with the keyboard alone', async ({ page }) => {
	const { component, answer } = await open(page);
	await component.getByRole('button', { name: 'Clear' }).click();
	await expect(component.locator('.route-pin')).toHaveCount(0);

	const place = component.getByRole('button', { name: 'Use the middle of the map' });
	await place.press('Enter');
	await expect(component.locator('.route-pin')).toHaveCount(1);
	const map = component.locator('.leaflet-container');
	await map.focus();
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(500);
	await place.press('Enter');
	await expect(component.locator('.route-pin')).toHaveCount(2);
	await expect(answer).toHaveText(/min/);
});

test('A can be dragged somewhere else', async ({ page }) => {
	const { component, answer } = await open(page);
	await page.waitForTimeout(800); // The map glides to fit the route first.
	const pin = component.locator('.route-pin.pin-A');
	await pin.scrollIntoViewIfNeeded();
	const from = (await pin.boundingBox())!;
	await page.mouse.move(from.x + 16, from.y + 12);
	await page.mouse.down();
	await page.mouse.move(from.x + 40, from.y - 20, { steps: 5 });
	await page.mouse.up();
	await expect(component.getByText('Trafalgar Square', { exact: true })).toHaveCount(0);
	await expect(answer).toHaveText(/min/);
	await expect(component.locator('.route-line')).toBeAttached();
});

test('nothing is cut off on a small phone with very large text', async ({ page }) => {
	const { component } = await open(page);
	await page.setViewportSize({ width: 320, height: 640 });
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const panel = component.locator('.panel');
	expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
	const names = component.locator('.place');
	expect((await names.first().boundingBox())!.width).toBeGreaterThan(120);
	const [controls, map] = [(await panel.boundingBox())!, (await component.locator('.map-box').boundingBox())!];
	expect(controls.y).toBeGreaterThanOrEqual(map.y + map.height - 1);
});

test('both pins stay in view when the space around the map shrinks', async ({ page }) => {
	const { component } = await open(page);
	await component.evaluate((el) => (el.parentElement!.style.width = '280px'));
	const map = component.locator('.map-box');
	for (const letter of ['A', 'B']) {
		await expect
			.poll(async () => {
				const box = (await map.boundingBox())!;
				const pin = (await component.locator(`.route-pin.pin-${letter}`).boundingBox())!;
				return pin.x >= box.x && pin.x + pin.width <= box.x + box.width;
			})
			.toBe(true);
	}
});

test('Fix the map is visible beside the credit and reachable by keyboard', async ({ page, browserName }) => {
	const { component } = await open(page);
	const credit = component.locator('.leaflet-control-attribution');
	const osm = credit.getByRole('link', { name: '© OpenStreetMap contributors', exact: true });
	const fix = credit.getByRole('link', { name: 'Fix the map' });
	await expect(fix).toHaveAttribute('href', 'https://www.openstreetmap.org/fixthemap', { timeout: 1500 });
	await osm.focus();
	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	await expect(fix).toBeFocused();
	const bounds = (await component.locator('.map-box').boundingBox())!;
	for (const link of [osm, fix]) {
		const box = (await link.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(bounds.x);
		expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
	}
});

test('keyboard focus follows the disappearing Clear and placement controls', async ({ page }) => {
	const { component } = await open(page);
	const button = (name: string) => component.getByRole('button', { name, exact: true });
	const place = button('Use the middle of the map');
	await button('Clear').press('Enter');
	await expect(component.locator('.leaflet-container')).toBeFocused({ timeout: 1000 });
	await place.press('Enter');
	await expect(place).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(button('Move B')).toBeFocused();
	await button('Move A').press('Enter');
	await place.press('Enter');
	await expect(button('Move A')).toBeFocused();
});

test('every button is big enough for a thumb', async ({ page }) => {
	await page.goto('/maps/location', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Routing' }).or(page.getByRole('tab', { name: 'Routing' })).first().click();
	const buttons = page.locator('.map-routing-container .panel button');
	await expect(buttons).toHaveCount(4);
	for (const button of await buttons.all()) {
		expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}
});
