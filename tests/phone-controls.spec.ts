import { expectReadable } from './phone-contrast';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 812 } });

for (const theme of ['dark', 'light']) {
	test(`switch labels are readable in ${theme} mode`, async ({ page }) => {
		await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		await page.goto('/switch', { waitUntil: 'networkidle' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		const labels = page.locator('.switch-demo .switch-wrapper:not(.switch-disabled) .switch-label');
		await expect(labels).toHaveCount(8);
		await expectReadable(labels);
	});
}
