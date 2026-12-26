import { expect, test } from '@playwright/test';

// The colour field has to be a real, usable control: a colour input big enough to hit,
// reachable by mouse and keyboard, a code box that can be typed in, and readable in the dark.

const input = (page: import('@playwright/test').Page) => page.locator('input[type="color"][name="blanket"]');

test('the colour input is big enough to press, and a click lands on it', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const box = await input(page).boundingBox();
	expect(box, 'the colour input must take up space').not.toBeNull();
	expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);

	await input(page).scrollIntoViewIfNeeded();
	await input(page).click();
	await expect(input(page)).toBeFocused();
});

test('a half-typed or bad code leaves the colour alone, and blur puts it back', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const hex = page.getByLabel(/colour code/i);
	const before = await input(page).inputValue();
	await hex.fill('#12');
	await expect(input(page)).toHaveValue(before);
	await hex.fill('nonsense');
	await expect(input(page)).toHaveValue(before);
	await hex.blur();
	await expect(hex).toHaveValue(new RegExp(`^${before}$`, 'i'));
});

test('a colour pasted with a space in front keeps its end', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const hex = page.getByLabel(/colour code/i);
	await hex.selectText();
	// This follows the box's own limits, as a paste would. `fill` ignores them.
	await hex.evaluate(() => document.execCommand('insertText', false, ' #12ab34'));
	await expect(input(page)).toHaveValue('#12ab34');
});

test('on a phone, nothing zooms in and every preset is big enough to tap', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await expect(page.getByLabel(/colour code/i)).toHaveCSS('font-size', '16px');
	for (const preset of await page.locator('.preset-swatch').all()) {
		const box = (await preset.boundingBox())!;
		expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
	}
});

test('Tab reaches the colour, with a focus ring you can see', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	await page.locator('input[name="zoomies"]').focus();
	await page.keyboard.press('Tab');
	// Chrome tabs to the colour input. Safari leaves colour inputs out of the tab order, so
	// there the next stop is the code box, which changes the same colour by typing.
	const stop = page.locator(':focus');
	await expect(stop).toHaveCount(1);
	await expect(stop).toHaveAttribute('class', /color-(input|hex)/);
	await expect(stop).toHaveCSS('outline-style', 'solid');
	await expect(stop).not.toHaveCSS('outline-width', '0px');
});

test('a colour code can be typed, and the colour follows', async ({ page }) => {
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const hex = page.getByLabel(/colour code/i);
	await hex.fill('#12ab34');
	await expect(input(page)).toHaveValue('#12ab34');
});

test('in the dark, the code box and the presets are not white', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/forms', { waitUntil: 'networkidle' });
	const lightness = (css: string) => css.match(/\d+/g)!.slice(0, 3).map(Number).reduce((a, b) => a + b, 0) / 3;
	const hexBg = await page.getByLabel(/colour code/i).evaluate((el) => getComputedStyle(el).backgroundColor);
	const presetsBg = await page.locator('.color-presets').first().evaluate((el) => getComputedStyle(el).backgroundColor);
	expect(lightness(hexBg)).toBeLessThan(90);
	expect(lightness(presetsBg)).toBeLessThan(90);
});
