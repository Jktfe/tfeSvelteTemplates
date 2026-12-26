import { expect, test } from '@playwright/test';

test('shadows show only where there is more to scroll to', async ({ page }) => {
	await page.goto('/scrollshadows', { waitUntil: 'networkidle' });
	const frame = page.locator('.scroll-shadows-container').first();
	const shadows = () =>
		frame.evaluate((el) =>
			['::before', '::after'].map((edge) => Number(getComputedStyle(el, edge).opacity))
		);
	const scrollTo = (part: number) =>
		frame.locator('.scroll-content').evaluate((el, part) => {
			el.scrollTop = (el.scrollHeight - el.clientHeight) * part;
		}, part);

	await expect.poll(shadows).toEqual([0, 1]);
	await scrollTo(0.5);
	await expect.poll(shadows).toEqual([1, 1]);
	await scrollTo(1);
	await expect.poll(shadows).toEqual([1, 0]);
});

test('shows no shadows when everything fits', async ({ page }) => {
	await page.goto('/scrollshadows', { waitUntil: 'networkidle' });
	const frame = page.locator('.scroll-shadows-container').first();
	await frame.locator('.item').evaluateAll((items) => items.slice(1).forEach((item) => item.remove()));

	const shadows = () =>
		frame.evaluate((el) =>
			['::before', '::after'].map((edge) => Number(getComputedStyle(el, edge).opacity))
		);
	await expect.poll(shadows).toEqual([0, 0]);
});
