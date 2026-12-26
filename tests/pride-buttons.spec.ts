import { expect, test } from '@playwright/test';

test('the cookie banner waits its turn instead of taking the keyboard', async ({ page }) => {
	await page.goto('/cookiebanner', { waitUntil: 'networkidle' });
	await expect(page.getByRole('button', { name: 'Accept All' })).toBeVisible();
	expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('the do-not-press button answers back', async ({ page }) => {
	await page.goto('/tactilebutton', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Do not press' }).click();
	await expect(page.locator('.demo-canvas').getByRole('status')).toContainText('You pressed it');
});

test('the cookie banner stays in its pretend shop and can be asked for again', async ({ page }) => {
	await page.goto('/cookiebanner', { waitUntil: 'networkidle' });
	const banner = page.getByRole('region', { name: 'Cookie consent' });
	const stage = await page.locator('.demo-canvas').boundingBox();
	const box = await banner.boundingBox();
	expect(box!.y).toBeGreaterThanOrEqual(stage!.y);
	expect(box!.y + box!.height).toBeLessThanOrEqual(stage!.y + stage!.height);
	await page.getByRole('button', { name: 'Accept All' }).click();
	await expect(banner).toHaveCount(0);
	await page.getByRole('button', { name: 'Ask me about cookies again' }).click();
	await expect(banner).toBeVisible();
});
