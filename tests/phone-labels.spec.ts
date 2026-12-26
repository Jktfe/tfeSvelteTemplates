import { expect, test } from '@playwright/test';
import { expectReadable } from './phone-contrast';

test.use({ viewport: { width: 375, height: 812 } });

for (const theme of ['dark', 'light']) {
	test(`ScrollShadows controls and items remain readable in ${theme} mode`, async ({ page }) => {
		await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		await page.goto('/scrollshadows', { waitUntil: 'networkidle' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		const demo = page.locator('.demo-layout');
		await expect(demo.getByRole('slider', { name: 'Shadow Size (px)' })).toBeVisible();
		const labels = demo.locator('.controls label, .item');
		await expect(labels).toHaveCount(17);
		await expectReadable(labels);
		await demo.getByRole('switch').click();
		await expect(demo.locator('.content-list')).toHaveClass(/horizontal/);
		await expectReadable(labels);
	});

	test(`ProgressRing numbers and completion mark remain readable in ${theme} mode`, async ({ page }) => {
		await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		await page.goto('/progressring', { waitUntil: 'networkidle' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		const labels = page.locator('.pr-row .progress-label strong');
		await expect(labels).toHaveText(['25%', '50%', '75%', '✓']);
		await expectReadable(labels);
		const live = page.locator('.pr-live .progress-label strong');
		await expect(live).toBeVisible();
		await expectReadable(live);
		await expect(live).toHaveText('Done', { timeout: 8000 });
		await expectReadable(live);
	});
}
