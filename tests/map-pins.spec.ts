import { expect, test } from '@playwright/test';
import { standInForAnalytics } from './analytics';
import { blankMapTiles } from './blank-map-tiles';

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await blankMapTiles(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/maps', { waitUntil: 'networkidle' });
});

test('choose, rename, move and remove a picnic pin using the keyboard', async ({ page }) => {
	await page.getByRole('tab', { name: 'Add and edit pins' }).click();
	const map = page.locator('.map-markers-container');
	const button = (name: string) => map.getByRole('button', { name, exact: true });
	const dialog = map.getByRole('dialog');
	const canvas = map.locator('.leaflet-container');
	await canvas.focus();
	await page.keyboard.press('ArrowRight');
	await button('Add at centre').press('Enter');
	await dialog.getByLabel('Name').fill('The sandwiches');
	await button('Save').press('Enter');
	await expect(button('Add at centre')).toBeFocused();
	await expect(map.locator('.leaflet-marker-icon')).toHaveCount(3);
	await canvas.focus();
	await page.keyboard.press('ArrowLeft');
	await map.getByRole('combobox').selectOption({ label: 'The sandwiches' });
	await button('Edit pin').press('Enter');
	await dialog.getByLabel('Name').fill('The crumbs');
	await dialog.getByRole('checkbox').check();
	await button('Save').press('Enter');
	const pin = map.getByAltText('The crumbs');
	await expect(pin).toHaveCount(1);
	const box = (await canvas.boundingBox())!;
	await expect.poll(async () => {
		const point = (await pin.boundingBox())!;
		return Math.abs(point.x + point.width / 2 - box.x - box.width / 2);
	}).toBeLessThan(2);
	await map.getByRole('combobox').selectOption({ label: 'The crumbs' });
	await button('Edit pin').press('Enter');
	await button('Delete pin').press('Enter');
	await expect(pin).toHaveCount(0);
	await expect(map.getByRole('status')).toContainText('Showing 2 of 2');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a tap opens a draft and Escape discards it', async ({ page }) => {
	await page.getByRole('tab', { name: 'Add and edit pins' }).click();
	const map = page.locator('.map-markers-container');
	const canvas = map.locator('.leaflet-container');
	const position = { x: 85, y: 130 };
	if (await page.evaluate(() => navigator.maxTouchPoints)) await canvas.tap({ position });
	else await canvas.click({ position });
	await expect(map.getByRole('dialog')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(map.getByRole('dialog')).toHaveCount(0);
	await expect(map.locator('.leaflet-marker-icon')).toHaveCount(2);
});

test('read-only pins show details and a filter hides unrelated pins', async ({ page }) => {
	await page.getByRole('tab', { name: 'Dense markers' }).click();
	const map = page.locator('.map-markers-container');
	await map.getByRole('group').getByRole('button', { name: /^Cafe / }).click();
	const pin = map.locator('.leaflet-marker-icon').first();
	await pin.press('Enter');
	await expect(map.locator('.leaflet-popup-content')).toContainText('cafe');
	await expect(map.getByRole('button', { name: 'Edit pin' })).toHaveCount(0);
	await map.getByRole('button', { name: /^All / }).click();
	await expect(map.locator('.leaflet-popup-content')).toHaveCount(0);
});

test('dragging a pin updates the saved position and opens no draft', async ({ page }) => {
	await page.getByRole('tab', { name: 'Add and edit pins' }).click();
	const map = page.locator('.map-markers-container');
	const pin = map.getByAltText('Where Dad said to meet');
	await pin.scrollIntoViewIfNeeded();
	const box = (await pin.boundingBox())!;
	await page.mouse.move(box.x + 12, box.y + 15);
	await page.mouse.down();
	await page.mouse.move(box.x - 18, box.y + 45, { steps: 6 });
	await page.mouse.up();
	await expect.poll(async () => (await pin.boundingBox())!.x).toBeLessThan(box.x - 20);
	await expect(map.getByRole('dialog')).toHaveCount(0);
	await pin.press('Enter');
	await expect(map.getByLabel('Name', { exact: true })).toHaveValue('Where Dad said to meet');
	await page.keyboard.press('Escape');
	await expect(pin).toBeFocused();
});

for (const route of ['/maps', '/maps/location']) {
	test(`the tabs on ${route} are big enough for a thumb`, async ({ page }) => {
		await page.goto(route, { waitUntil: 'networkidle' });
		const tabs = await page.getByRole('tab').all();
		expect(tabs.length).toBeGreaterThan(3);
		for (const tab of tabs) expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	});
}
