import { expect, test } from '@playwright/test';

const examples = [
	['splitview', '.splitter', 'backgroundColor'],
	['audioplayer', '.player', 'backgroundColor'],
	['uploaddropzone', '.upload-dropzone .box', 'backgroundColor'],
	['readingtoc', '.reading-toc.rail', 'color'],
	['richtexteditor', '.rte', 'backgroundColor'],
	['expandingcard', '.tfe-expanding-card', 'backgroundColor'],
	['datagrid', '.sheet .wx-cell', 'color']
] as const;

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows the page, section and system theme`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		if (route === 'audioplayer') {
			await page.route('**/*', (intercept) =>
				intercept.request().resourceType() === 'media' || /\.mp3/i.test(intercept.request().url())
					? intercept.abort()
					: intercept.continue()
			);
		}
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		const target = demo.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();
		if (route === 'audioplayer') {
			expect(await target.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
		}
		await toggle.click();
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();
		expect([light, dark]).not.toContain('rgba(0, 0, 0, 0)');

		await demo.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await expect.poll(colour).toBe(light);
		await toggle.click();
		await demo.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).toBe(dark);

		await demo.evaluate((el) => el.removeAttribute('data-theme'));
		await expect.poll(colour).toBe(light);
		await page.locator('html').evaluate((el) => el.removeAttribute('data-theme'));
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(colour).toBe(dark);
	});
}

test('the floating contents drawer keeps the theme of its section', async ({ page }) => {
	await page.goto('/readingtoc', { waitUntil: 'networkidle' });
	const demo = page.locator('.cp-demo__shell');
	await demo.getByLabel('In a drawer').check();
	await page.getByRole('button', { name: 'Contents', exact: true }).click();
	const drawer = page.locator('.reading-toc.drawer');
	await expect(drawer).toBeVisible();
	for (const theme of ['dark', 'light']) {
		await drawer.evaluate((el, value) => el.parentElement!.setAttribute('data-theme', value), theme);
		await expect(drawer).toHaveCSS('color-scheme', theme);
	}
});
