import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

async function open(page: Page, route: string) {
	await standInForAnalytics(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(route, { waitUntil: 'networkidle' });
}

/** Scroll until the element sits just above the bottom edge of the screen. */
async function putAtBottom(page: Page, selector: string) {
	await page.locator(selector).first().evaluate((el) => {
		const room = document.createElement('div');
		room.style.height = '100vh';
		document.body.prepend(room);
		window.scrollTo({
			top: el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 12,
			behavior: 'instant'
		});
	});
}

test('datepicker: the calendar stays on the screen wherever the button is', async ({ page }) => {
	await open(page, '/datepicker');
	await putAtBottom(page, '.field');
	const before = await page.evaluate(() => window.scrollY);
	await page.locator('.field').first().click();
	const calendar = (await page.locator('dialog[open]').boundingBox())!;
	const screen = page.viewportSize()!;
	expect(calendar.y).toBeGreaterThanOrEqual(0);
	expect(calendar.x).toBeGreaterThanOrEqual(0);
	expect(calendar.y + calendar.height).toBeLessThanOrEqual(screen.height);
	expect(calendar.x + calendar.width).toBeLessThanOrEqual(screen.width);
	await expect(page.locator('dialog[open] [tabindex="0"]')).toBeFocused();
	// The calendar comes to the button. The page must not jump to the calendar.
	expect(await page.evaluate(() => window.scrollY)).toBe(before);
});
