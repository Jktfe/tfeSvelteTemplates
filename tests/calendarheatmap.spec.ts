import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/calendarheatmap', { waitUntil: 'networkidle' });
});

test('the container chooses the layout and arrows move real focus', async ({ page }) => {
	const calendar = page.locator('.calendar-heatmap-container');
	const days = calendar.locator('.calendar-cell:visible');
	const current = calendar.locator('button[tabindex="0"]');
	await expect(current).toHaveCount(1);
	await calendar.evaluate(el => el.style.width = '216px');
	await expect(calendar.locator('.paging')).toBeVisible();
	await calendar.getByLabel('Previous month').click();
	expect(await days.count()).toBeGreaterThanOrEqual(28);
	expect((await days.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await days.first().focus();
	await page.keyboard.press('ArrowRight');
	await expect(days.nth(1)).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(days.nth(8)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowLeft');
	await expect(days.first()).toBeFocused();
	await page.keyboard.press('ArrowLeft');
	await expect(days.last()).toBeFocused();
	await expect(current).toBeFocused();
	expect(await calendar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('wide calendars keep large targets for touch and move by week on desktop', async ({ page, hasTouch }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	const days = page.locator('.calendar-cell:visible');
	if (hasTouch) {
		await expect(page.getByLabel('Previous month')).toBeVisible();
		expect((await days.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
		await days.first().tap();
		await expect(days.first()).toHaveAttribute('tabindex', '0');
		return;
	}
	await expect(days).toHaveCount(365);
	await days.first().focus();
	await page.keyboard.press('ArrowRight');
	await expect(days.nth(7)).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(days.nth(8)).toBeFocused();
	await page.keyboard.press('End');
	await expect(days.last()).toBeFocused();
	await page.keyboard.press('Home');
	await expect(days.first()).toBeFocused();
});

test('a tap leaves the date and count in view', async ({ page, hasTouch }) => {
	const day = page.locator('.calendar-cell:visible').last();
	if (hasTouch) await day.tap();
	else await day.click();
	await expect(page.locator('.calendar-heatmap-container .detail')).toHaveText((await day.getAttribute('aria-label'))!);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
