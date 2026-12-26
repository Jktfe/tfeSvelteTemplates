import { expect, test } from '@playwright/test';
import { expectReadable } from './phone-contrast';

test.use({ viewport: { width: 375, height: 812 } });

for (const theme of ['light', 'dark']) {
	test.describe(theme, () => {
		test.beforeEach(async ({ page }) => {
			await page.addInitScript(value => localStorage.setItem('tfe-theme', value), theme);
		});

		for (const [route, selector] of [
			['codeblock', '.variant-lined .gutter, .variant-diff .gutter, .diff-add .diff-mark, .diff-del .diff-mark'],
			['pathmarquee', '.bead'],
			['masonrygrid', '.demo-layout figcaption'],
			['divider', '.divider-label'],
			['morphingdialog', '.md-biscuit, .md-red, .md-number'],
			['gantt', '.g-section p, .g-state'],
			['breadcrumbs', '.crumb-ellipsis'],
			['filterchips', '.tfe-chip-count'],
			['stepper', '.stepper .name, .stepper .number, .stepper p'],
			['colorpicker', '.cp-demo-state code'],
			['cookiebanner', '.tfe-cookies :is(p, summary, label span, button)']
		]) {
			test(route + ' labels are readable', async ({ page }) => {
				await page.goto('/' + route, { waitUntil: 'networkidle' });
				await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
				if (route === 'cookiebanner') await page.locator('.tfe-cookies summary').click();
				const labels = page.locator(selector);
				await expect(labels.first()).toBeVisible();
				await expectReadable(labels);
				if (route === 'filterchips') {
					await expect(labels.first()).toHaveCSS('opacity', '1');
				}
				if (route === 'colorpicker') {
					const input = page.locator('.cp-demo-stage input[type="text"]').first();
					const value = theme === 'dark' ? '#181818' : '#ffffff';
					await input.fill(value);
					await input.blur();
					await expect(labels.first()).toHaveText(value);
					await expectReadable(labels);
				}
			});
		}
	});
}
