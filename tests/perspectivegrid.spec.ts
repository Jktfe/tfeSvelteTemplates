import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/perspectivegrid', { waitUntil: 'networkidle' });
});

const floor = (page: Page) => page.locator('.tfe-floor').first();
const tiles = (page: Page) => floor(page).locator('.tfe-floor-tiles');
const movement = (page: Page) => tiles(page).evaluate((el) => getComputedStyle(el).transform);
const wait = (page: Page) => page.waitForTimeout(250);

test('the floor rolls towards you, and Pause holds it', async ({ page }) => {
	await floor(page).scrollIntoViewIfNeeded();
	const first = await movement(page);
	await wait(page);
	expect(await movement(page)).not.toBe(first);
	await page.locator('.cp-demo__shell').getByRole('button', { name: 'Pause', exact: true }).click();
	await wait(page); // Give the pause a moment to land.
	const held = await movement(page);
	await wait(page);
	expect(await movement(page)).toBe(held);
});

test('with less movement it stands still, still tilted', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(tiles(page)).toHaveCSS('animation-name', 'none');
	await expect(tiles(page)).not.toHaveCSS('transform', 'none');
});

test('it rolls by exactly one square, so nobody sees the join', async ({ page }) => {
	await floor(page).scrollIntoViewIfNeeded();
	const at = async (part: number) => {
		await tiles(page).evaluate((el, part) => {
			const roll = el.getAnimations()[0];
			roll.pause();
			roll.currentTime = Number(roll.effect!.getTiming().duration) * part;
		}, part);
		return floor(page).screenshot();
	};
	const start = await at(0);
	const end = await at(0.9999);
	const half = await at(0.5);
	const different = (one: Buffer, two: Buffer) =>
		page.evaluate(
			async (pictures) => {
				const [a, b] = await Promise.all(
					pictures.map(async (data) => {
						const image = new Image();
						image.src = 'data:image/png;base64,' + data;
						await image.decode();
						const canvas = document.createElement('canvas');
						canvas.width = image.width;
						canvas.height = image.height;
						const context = canvas.getContext('2d')!;
						context.drawImage(image, 0, 0);
						return context.getImageData(0, 0, image.width, image.height).data;
					})
				);
				return a.filter((value, i) => Math.abs(value - b[i]) > 40).length;
			},
			[one.toString('base64'), two.toString('base64')]
		);
	// Half a square along looks plainly different. A whole square looks the same.
	const halfway = await different(start, half);
	expect(halfway).toBeGreaterThan(200);
	expect(await different(start, end)).toBeLessThan(halfway / 10);
});

test('only the floor is skipped off screen, so the words and the height stay put', async ({ page }) => {
	await expect(floor(page)).toHaveCSS('content-visibility', 'visible');
	await expect(floor(page).locator('.tfe-floor-view')).toHaveCSS('content-visibility', 'auto');
	await expect(floor(page).locator('.tfe-floor-view')).toHaveAttribute('aria-hidden', 'true');
});

test('nothing scrolls sideways on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the lines are a different colour in light and dark', async ({ page }) => {
	const view = page.locator('.tfe-floor').nth(1).locator('.tfe-floor-tiles');
	await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
	const light = await view.evaluate((el) => getComputedStyle(el).backgroundImage);
	await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
	const dark = await view.evaluate((el) => getComputedStyle(el).backgroundImage);
	expect(dark).not.toBe(light);
});
