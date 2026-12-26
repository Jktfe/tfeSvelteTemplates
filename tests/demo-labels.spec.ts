import { expect, test } from '@playwright/test';
import { expectReadable } from './phone-contrast';

test.use({ viewport: { width: 375, height: 812 } });

for (const theme of ['light', 'dark']) {
	test.describe(theme, () => {
		test.beforeEach(async ({ page }) => {
			await page.addInitScript(t => localStorage.setItem('tfe-theme', t), theme);
		});

		for (const [route, selector] of [
			['emptystate', '.tfe-empty-title, .tfe-empty-words, .es-link'],
			['tactilebutton', '.demo-canvas p']
		]) {
			test(route + ' labels contrast with their own surfaces', async ({ page }) => {
				// Wait until the page is ready, or the first press can come too soon to count.
				await page.goto('/' + route, { waitUntil: 'networkidle' });
				await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
				const labels = page.locator('.cp-demo').locator(selector);
				await expect(labels.first()).toBeVisible();
				await expectReadable(labels);
				if (route === 'emptystate') {
					await page.locator('.es-input').fill('no matching deployment');
					const clear = page.getByRole('button', { name: 'Clear search', exact: true });
					await expect(clear).toBeVisible();
					await expectReadable(clear);
					await clear.click();
					await expect(page.locator('.es-input')).toHaveValue('');
				}
			});
		}

		test('form labels, errors and choices contrast with the card', async ({ page }) => {
			await page.goto('/forms', { waitUntil: 'networkidle' });
			await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
			const form = page.locator('.forms-card');
			const labels = form.locator('.field-label, .field-help, .required, .range-labels, .radio-label, .checkbox-label, .switch-label, .btn-primary');
			await expectReadable(labels);
			await form.getByRole('button', { name: 'Show me every mistake' }).click();
			await expect(form.locator('.field-error')).toHaveCount(11);
			await expectReadable(form.locator('.field-error'));
			await expectReadable(labels);
		});
	});
}
