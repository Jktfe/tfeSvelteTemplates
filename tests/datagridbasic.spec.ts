import { expect, test, type Page } from '@playwright/test';

const staff = (page: Page) => page.getByRole('table', { name: 'Staff of the haunted hotel' });
const wide = (page: Page) => page.setViewportSize({ width: 1280, height: 900 });
const phone = (page: Page) => page.setViewportSize({ width: 320, height: 800 });
const names = (page: Page) => staff(page).locator('tbody td:first-child').allInnerTexts();

test.beforeEach(async ({ page }) => {
	await page.goto('/datagrid', { waitUntil: 'networkidle' });
});

test('a heading sorts, from the mouse and the keyboard, at every size', async ({ page }) => {
	await wide(page);
	await staff(page).getByRole('button', { name: 'Salary' }).click();
	await expect.poll(async () => (await names(page))[0]).toBe('Gerald'); // £4,000
	await phone(page);
	await staff(page).getByRole('button', { name: 'Hired' }).click();
	await expect.poll(async () => (await names(page))[0]).toBe('Sir Reginald'); // 1689
	await staff(page).getByRole('button', { name: 'Hired' }).press('Enter');
	await expect.poll(async () => (await names(page))[0]).toBe('Priya'); // 2025
	await expect(staff(page).getByRole('columnheader', { name: 'Hired' })).toHaveAttribute('aria-sort', 'descending');
});

test('on a phone, everything about somebody is on their card', async ({ page }) => {
	await phone(page);
	const card = staff(page).getByRole('row').filter({ hasText: 'Lady Agatha' });
	for (const words of ['Walks through walls', 'Haunting', 'working', '£84,000', '31 Oct 1742']) {
		await card.getByText(words, { exact: true }).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect(card.getByText(words, { exact: true })).toBeInViewport({ ratio: 1 });
	}
	// Nothing is off to the side, and it's still a table to a screen reader.
	expect(await staff(page).evaluate((el) => el.parentElement!.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
	await expect(card.getByRole('cell')).toHaveCount(6);
	await expect(staff(page).getByRole('columnheader')).toHaveCount(6);
	expect(await card.getByRole('cell').nth(1).evaluate((el) => getComputedStyle(el, '::before').content)).toContain('Job');
});

test('it fits a small phone with doubled text', async ({ page }) => {
	await phone(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
	for (const grid of await page.locator('.data-grid:has(.scroller)').all()) {
		expect(await grid.locator('.scroller').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
		expect(await grid.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
	}
});

test('the keyboard keeps its place at the last page', async ({ page }) => {
	const grid = page.locator('.data-grid').first();
	const next = grid.getByRole('button', { name: 'Next' });
	await next.focus();
	for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
	await expect(grid.getByRole('status')).toHaveText('11 to 13 of 13');
	await expect(next).toBeFocused();
});

test('a button in a cell works, and stays with its row after sorting', async ({ page }) => {
	const lost = page.getByRole('table', { name: 'Lost property' });
	await lost.getByRole('button', { name: 'What' }).click();
	await lost.getByRole('row').filter({ hasText: 'A head' }).getByRole('button').click();
	await expect(page.getByText('Please bring proof of neck.')).toBeVisible();
});

test('it keeps its size in a row of boxes', async ({ page }) => {
	await wide(page);
	const width = await page.locator('.data-grid').first().evaluate((el) => {
		el.parentElement!.style.display = 'flex';
		return el.getBoundingClientRect().width;
	});
	expect(width).toBeGreaterThan(200);
});

test('a card doesn’t stay coloured in after a tap', async ({ browser }) => {
	const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
	const page = await context.newPage();
	await page.goto(test.info().project.use.baseURL + '/datagrid', { waitUntil: 'networkidle' });
	const card = staff(page).getByRole('row').filter({ hasText: 'Lady Agatha' });
	const colour = () => card.evaluate((el) => getComputedStyle(el).backgroundColor);
	const before = await colour();
	await card.getByText('Haunting').tap();
	expect(await colour()).toBe(before);
	await context.close();
});
