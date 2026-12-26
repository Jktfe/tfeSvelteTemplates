import { expect, test } from '@playwright/test';

const examples = [
	['avatar', '.avatar .status', 'borderTopColor'],
	['alertbanner', '.alert-banner', 'backgroundColor'],
	['badgepill', '.badge-soft', 'backgroundColor'],
	['ratingstars', '.rating-stars path', 'stroke'],
	['copybutton', '.copy-btn', 'backgroundColor'],
	['kbdshortcut', '.shortcut .key', 'color'],
	['treeview', '.tree-label', 'color'],
	['colorpicker', '.cp', 'backgroundColor']
] as const;

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows the page, section and system theme`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		const target = demo.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();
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
