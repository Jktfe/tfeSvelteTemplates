import { expect, test, type Locator, type Page } from '@playwright/test';

const board = (page: Page) => page.getByRole('group', { name: 'Kitchen prices' });
const news = (page: Page) => page.getByRole('group', { name: 'House news' });
const left = (ticker: Locator) => ticker.locator('ul').first().evaluate((el) => el.getBoundingClientRect().left);

/** How far it moves in a fifth of a second. It gets a moment to stop first. */
async function moves(ticker: Locator) {
	await ticker.page().waitForTimeout(100);
	const before = await left(ticker);
	await ticker.page().waitForTimeout(200);
	return Math.abs((await left(ticker)) - before);
}

async function open(page: Page) {
	await page.goto('/tickertape', { waitUntil: 'networkidle' });
	await board(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.mouse.move(1, 1);
}

test('it rolls, and the pause button stops it', async ({ page }) => {
	await open(page);
	expect(await moves(board(page))).toBeGreaterThan(1);
	const pause = board(page).getByRole('button', { name: 'Pause' });
	await pause.click();
	expect(await moves(board(page))).toBe(0);
	await pause.click();
	expect(await moves(board(page))).toBeGreaterThan(1);
});

test('it stops while someone points at it', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	await open(page);
	await board(page).locator('.window').hover();
	expect(await moves(board(page))).toBe(0);
});

test('a tap does not stop it for good', async ({ browser }) => {
	const phone = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
	const page = await phone.newPage();
	await page.goto('/tickertape', { waitUntil: 'networkidle' });
	const ticker = board(page);
	await ticker.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await ticker.locator('.window').tap();
	expect(await moves(ticker)).toBeGreaterThan(1);
	await phone.close();
});

test('the join between the two lists never shows', async ({ page }) => {
	await open(page);
	for (const ticker of [board(page), news(page)]) {
		const gap = await ticker.evaluate((el) => {
			const [first, second] = [...el.querySelectorAll('ul')].map((list) => list.getBoundingClientRect());
			return { join: Math.abs(first.right - second.left), wide: first.width - el.querySelector('.window')!.clientWidth };
		});
		expect(gap.join).toBeLessThan(1);
		expect(gap.wide).toBeGreaterThanOrEqual(-1);
	}
});

test('eating a biscuit changes the price, and lights it up', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Eat a biscuit' }).click();
	const price = board(page).locator('b').first();
	await expect(price).toHaveText('11 left');
	expect(await price.evaluate((el) => el.getAnimations().length)).toBe(1);
});

test('Tab reaches a link once, and the board stops there', async ({ page }) => {
	await open(page);
	const link = news(page).getByRole('link');
	await expect(link).toHaveCount(1);
	await link.focus();
	expect(await moves(news(page))).toBe(0);
	const inside = await link.evaluate((el) => {
		const [a, b] = [el.getBoundingClientRect(), el.closest('.window')!.getBoundingClientRect()];
		return a.right > b.left && a.left < b.right;
	});
	expect(inside).toBe(true);
});

test('with less motion, it stands still and can be scrolled', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect(await moves(board(page))).toBe(0);
	await expect(board(page).locator('ul')).toHaveCount(2);
	await expect(board(page).locator('ul').nth(1)).toBeHidden();
	expect(await board(page).locator('.window').evaluate((el) => ((el.scrollLeft = 50), el.scrollLeft))).toBe(50);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
