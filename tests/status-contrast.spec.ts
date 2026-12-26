import { expect, test, type Locator } from '@playwright/test';
import { expectReadable } from './phone-contrast';

test.use({ viewport: { width: 375, height: 812 } });

// expectReadable compares solid colours. A faded glyph can still fail even
// when its declared text colour passes, so check its opacity too.
async function checkGlyphs(glyphs: Locator) {
	await expect(glyphs.first()).toBeVisible();
	await expect.poll(() => glyphs.evaluateAll(nodes =>
		nodes.every(node => getComputedStyle(node).opacity === '1')
	)).toBe(true);
	await expectReadable(glyphs);
}

for (const theme of ['light', 'dark']) {
	test.describe(theme, () => {
		test.beforeEach(async ({ page }) => {
			await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		});

		test('toast triggers and messages stay readable through dismissal', async ({ page }) => {
			await page.goto('/toastnotification', { waitUntil: 'networkidle' });
			await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
			const triggers = page.locator('.tn-house button');
			await expect(triggers).toHaveCount(6);
			await expectReadable(triggers);
			for (const button of await triggers.all()) {
				await button.click();
				const toast = page.locator('.toast-item');
				await expect(toast.locator('p')).toBeVisible();
				await expect(toast).toHaveCSS('opacity', '1');
				await expectReadable(toast.locator('p, button, svg'));
				await toast.getByRole('button', { name: 'Close' }).click();
				await expect(toast).toHaveCount(0);
			}
		});

		test('grid sort arrows contrast before and after sorting', async ({ page }) => {
			await page.goto('/datagrid', { waitUntil: 'networkidle' });
			await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
			const heading = page.locator('.data-grid thead').first().getByRole('columnheader').first();
			const arrow = heading.locator('span');
			await expect(arrow).toHaveText('↕');
			await checkGlyphs(arrow);
			await heading.getByRole('button').focus();
			for (const direction of ['ascending', 'descending']) {
				await page.keyboard.press('Enter');
				await expect(heading).toHaveAttribute('aria-sort', direction);
				await checkGlyphs(arrow);
			}
		});

	});
}
