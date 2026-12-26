import { expect, test, type Locator, type Page } from '@playwright/test';

const ribbon = (page: Page) => page.locator('.atd-pie button');
const opacity = (words: Locator) => words.evaluate((el) => Number(getComputedStyle(el).opacity));

async function shows(button: Locator, which: 'first' | 'second') {
	await expect.poll(() => opacity(button.locator('.first'))).toBe(which === 'first' ? 1 : 0);
	await expect.poll(() => opacity(button.locator('.second'))).toBe(which === 'second' ? 1 : 0);
}

async function open(page: Page) {
	await page.goto('/animated-text', { waitUntil: 'networkidle' });
	await ribbon(page).scrollIntoViewIfNeeded();
}

test('pointing at it swaps the phrases, and moving away swaps them back', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	await open(page);
	await shows(ribbon(page), 'first');
	await ribbon(page).hover();
	await shows(ribbon(page), 'second');
	await page.mouse.move(0, 0);
	await shows(ribbon(page), 'first');
});

test('a tap swaps them, and another swaps them back', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'needs a touch screen');
	await open(page);
	await ribbon(page).tap();
	await shows(ribbon(page), 'second');
	await ribbon(page).tap();
	await shows(ribbon(page), 'first');
});

test('Enter and Space swap them too', async ({ page }) => {
	await open(page);
	await page.mouse.move(0, 0);
	await ribbon(page).focus();
	await page.keyboard.press('Enter');
	await shows(ribbon(page), 'second');
	await page.keyboard.press('Space');
	await shows(ribbon(page), 'first');
});

test('every letter fits on the curve, in capitals, Japanese, Korean or emoji', async ({ page }) => {
	await open(page);
	await page.getByLabel('Second').fill('Hi'); // So the first phrase decides the size.
	for (const phrase of ['Hi', 'A phrase of a fairly ordinary length', 'HOW MUCH WOOD WOULD A WOODCHUCK CHUCK IF A WOODCHUCK COULD', 'だれもケーキに触っていませんよ', '아무도 케이크를 만지지 않았어요', '🍰🍰🍰🍰🍰🍰🍰🍰🍰🍰🍰🍰']) {
		await page.getByLabel('First').fill(phrase);
		const { words, curve } = await ribbon(page).evaluate((el) => ({
			words: el.querySelector<SVGTextElement>('.first')!.getComputedTextLength(),
			curve: el.querySelector('path')!.getTotalLength()
		}));
		expect(words).toBeGreaterThan(0);
		expect.soft(words, phrase).toBeLessThan(curve);
	}
});

test('with less motion, they swap at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await ribbon(page).focus();
	await page.keyboard.press('Enter');
	expect(await opacity(ribbon(page).locator('.second'))).toBe(1);
});

test('without JavaScript, pointing still works', async ({ browser, baseURL, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/animated-text');
	await ribbon(page).hover();
	await shows(ribbon(page), 'second');
	await context.close();
});
