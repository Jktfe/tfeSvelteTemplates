import { expect, test, type Page } from '@playwright/test';

const message = 'The biscuits are behind the flour';
const order = (page: Page) => page.getByRole('button', { name: message });

async function open(page: Page) {
	await page.goto('/scrambledtext', { waitUntil: 'networkidle' });
	await order(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

test('it works itself out, and pressing it scrambles it again', async ({ page }) => {
	await open(page);
	await expect(order(page)).toHaveText(message);
	await order(page).click();
	await expect(order(page)).not.toHaveText(message);
	await expect(order(page)).toHaveText(message);
});

test('the page around it stays still', async ({ page }) => {
	await open(page);
	await expect(order(page)).toHaveText(message);
	const sizes = await order(page).evaluate(async (el) => {
		const seen = new Set<string>();
		(el as HTMLElement).click();
		for (let i = 0; i < 60; i++) {
			await new Promise(requestAnimationFrame);
			const { width, height } = el.closest('ol')!.getBoundingClientRect();
			seen.add(`${Math.round(width)} by ${Math.round(height)}`);
		}
		return [...seen];
	});
	expect(sizes).toHaveLength(1);
});

test("asking what's for tea gives a new answer each time", async ({ page }) => {
	await open(page);
	const ask = page.getByRole('button', { name: "What's for tea?" });
	await ask.click();
	// It waits until it's on the screen, and on a phone the answer starts just below.
	await page.locator('.answer').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(page.locator('.answer')).toHaveText('Leftovers again');
	await ask.click();
	await expect(page.locator('.answer')).toHaveText('Something beige');
});

test('with less motion, the words are never scrambled', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await order(page).click();
	await page.waitForTimeout(200);
	expect(await order(page).textContent()).toBe(message);
});

test('without JavaScript, the words are just there', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/scrambledtext');
	await expect(order(page)).toHaveText(message);
	await context.close();
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
