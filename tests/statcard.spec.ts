import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/statcard', { waitUntil: 'networkidle' });
});

const card = (page: import('@playwright/test').Page, title: string) =>
	page.locator('.stat-card').filter({ hasText: title });

test('eating a biscuit changes the card, and the keyboard stays put', async ({ page }) => {
	const eat = page.getByRole('button', { name: 'Eat a biscuit' });
	await expect(card(page, 'Biscuits left')).toContainText('No change');
	await eat.press('Enter');
	await expect(card(page, 'Biscuits left')).toContainText('5%');
	await expect(card(page, 'Biscuits left')).toContainText('✕');
	await expect(eat).toBeFocused();
});

test('a counting number is read once, and ends where it should', async ({ page }) => {
	const tea = card(page, 'Cups of tea');
	await tea.scrollIntoViewIfNeeded();
	const read = await tea.ariaSnapshot();
	expect(read.match(/2,480/g)).toHaveLength(1);
});

test('the cards add no headings', async ({ page }) => {
	await expect(page.locator('.stat-card').getByRole('heading')).toHaveCount(0);
});

test('nothing runs off a narrow screen, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.evaluate(() => (document.documentElement.style.fontSize = '32px'));
	const spilled = await page.locator('.stat-card').evaluateAll((cards) =>
		cards.filter((c) => c.scrollWidth > c.clientWidth + 1 || c.getBoundingClientRect().right > innerWidth + 1).map((c) => c.textContent)
	);
	expect(spilled).toEqual([]);
});

test('pointing at a card changes nothing', async ({ page }) => {
	const first = card(page, 'Biscuits left');
	const look = () => first.evaluate((el) => getComputedStyle(el).borderColor + getComputedStyle(el).boxShadow);
	const before = await look();
	await first.hover();
	await page.waitForTimeout(300);
	expect(await look()).toBe(before);
});

test('a long number stays on one line with large text on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.evaluate(() => (document.documentElement.style.fontSize = '32px'));
	const lines = await card(page, 'Large').locator('.value').evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
	expect(lines).toBe(1);
});
