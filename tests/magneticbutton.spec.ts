import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/magneticbutton', { waitUntil: 'networkidle' });
	await page.locator('.kitchen').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

const home = (page: Page, name: string) => page.locator('.home').filter({ hasText: name });

/** Points at a spot, measured from the middle of the button's home, and gives how far the button moves once it's still. */
async function pointAt(page: Page, name: string, across: number, down = 0) {
	const box = (await home(page, name).boundingBox())!;
	await page.mouse.move(box.x + box.width / 2 + across, box.y + box.height / 2 + down);
	await page.waitForTimeout(800);
	return shift(page, name);
}

const shift = (page: Page, name: string) =>
	home(page, name).evaluate((el) => {
		const { m41, m42 } = new DOMMatrix(getComputedStyle(el.firstElementChild!).transform);
		return { x: Math.round(m41), y: Math.round(m42) };
	});

test('one leans towards the pointer, one backs away, and both go home again', async ({ page }) => {
	await open(page);
	// 0.7 of the way. Browsers round to a pixel or so either side.
	expect(Math.abs((await pointAt(page, 'Pick me!', 40)).x - 28)).toBeLessThanOrEqual(2);
	expect((await pointAt(page, 'Pick me!', 0, -60)).y).toBeLessThan(-15); // It notices before the pointer arrives.
	expect(Math.abs((await pointAt(page, 'Not me', 40)).x + 32)).toBeLessThanOrEqual(2);
	expect(await pointAt(page, 'Not me', 0, 400)).toEqual({ x: 0, y: 0 });
	expect(await shift(page, 'Pick me!')).toEqual({ x: 0, y: 0 });
});

test('it never jumps when the pointer comes within reach', async ({ page }) => {
	await open(page);
	const height = (await home(page, 'Pick me!').boundingBox())!.height;
	expect(Math.abs((await pointAt(page, 'Pick me!', 0, height / 2 + 99)).y)).toBeLessThan(3);
});

test('things next to it can still be clicked', async ({ page }) => {
	await open(page);
	const clear = await home(page, 'Pick me!').evaluate((el) => {
		const { left, top, width } = el.getBoundingClientRect();
		return !el.contains(document.elementFromPoint(left + width / 2, top - 12));
	});
	expect(clear).toBe(true);
});

test('you can still click the one that backs away', async ({ page }) => {
	await open(page);
	await pointAt(page, 'Not me', 0, 5);
	await page.mouse.down();
	await page.mouse.up();
	await expect(page.getByText('They are not speaking to you.')).toBeVisible();
});

test('with less motion, it stays still', async ({ page }) => {
	await open(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await pointAt(page, 'Pick me!', 40)).toEqual({ x: 0, y: 0 });
});

test('it stays still for a finger, and fits a small phone with large text', async ({ browser }) => {
	const context = await browser.newContext({ hasTouch: true, viewport: { width: 320, height: 640 } });
	const page = await context.newPage();
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await page.getByRole('button', { name: 'Pick me!' }).tap();
	await expect(page.getByText('already broken a plate')).toBeVisible();
	expect(await shift(page, 'Pick me!')).toEqual({ x: 0, y: 0 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	await context.close();
});
