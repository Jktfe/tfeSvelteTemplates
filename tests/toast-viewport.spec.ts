import { expect, test } from '@playwright/test';

for (const width of [375, 1280]) {
	test(`two notifications stay in the viewport while scrolling at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 812 });
		await page.goto('/toastnotification', { waitUntil: 'networkidle' });
		const kettle = page.getByRole('button', { name: 'Kettle' });
		await kettle.click();
		const first = page.locator('.toast-item').first();
		await expect(first).toHaveCSS('opacity', '1');
		await page.getByRole('button', { name: 'Toaster' }).click({ timeout: 2500 });
		const second = page.locator('.toast-item').nth(1);
		await expect(second).toHaveCSS('opacity', '1');
		await expect(first).toBeInViewport({ ratio: 1 });
		await expect(second).toBeInViewport({ ratio: 1 });
		const before = await first.boundingBox();
		await page.evaluate(() => window.scrollBy({ top: innerHeight, behavior: 'instant' }));
		await expect(kettle).not.toBeInViewport();
		await expect(first).toBeInViewport({ ratio: 1, timeout: 1000 });
		await expect(second).toBeInViewport({ ratio: 1 });
		expect((await first.boundingBox())!.y).toBeCloseTo(before!.y, 0);
	});
}
