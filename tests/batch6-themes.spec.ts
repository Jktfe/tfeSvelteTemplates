import { expect, test } from '@playwright/test';

// A white outline and near-white text differ, but are still unreadable.
function luminance(rgb: string) {
	const [r, g, b] = rgb.match(/\d+/g)!.map((value) => {
		const c = Number(value) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function expectLightText(text: string, background: string) {
	expect((luminance(text) + 0.05) / (luminance(background) + 0.05)).toBeGreaterThanOrEqual(4.5);
}

const examples = [
	['sunburst', '.breadcrumb', 'backgroundColor'],
	['radialcluster', '.labels tspan', 'fill'],
	['bubblepacking', '.bubble-circle', 'stroke'],
	['bentogrid', '.bento-item', 'backgroundColor'],
	['floatingdock', '.dock-item', 'backgroundColor'],
	['navbar', '.navbar', 'backgroundColor'],
	['folderfiles', '.ff-cabinet', 'backgroundColor'],
	['staggeredmenu', '.sm-bar .menu-link:not(.active)', 'color'],
	['geo', '.geo-map .region', 'stroke']
] as const;

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows the page, section and system theme`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });

		const demo = page.locator('.cp-demo__shell');
		const framed = route === 'navbar' || route === 'floatingdock';
		const frame = demo.locator('iframe');
		if (framed) await frame.scrollIntoViewIfNeeded();
		const section = framed ? frame.contentFrame().locator('body') : demo;
		const target = section.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();
		await toggle.click();
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();
		expect([light, dark]).not.toContain('rgba(0, 0, 0, 0)');

		if (route === 'radialcluster') {
			expectLightText(dark, await target.evaluate((el) => getComputedStyle(el).stroke));
		}
		if (route === 'bentogrid') {
			for (const title of ["The cat's annual report", '5,840']) {
				const tile = demo.locator('.bento-item').filter({ hasText: title });
				const gradient = await tile.evaluate((el) => getComputedStyle(el).backgroundImage);
				const stops = gradient.match(/rgb\([^)]+\)/g) ?? [];
				expect(stops).toHaveLength(2);
				const text = await tile.locator('.bento-description').evaluate((el) => getComputedStyle(el).color);
				for (const stop of stops) expectLightText(text, stop);
			}
		}

		await section.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await expect.poll(colour).toBe(light);
		await toggle.click();
		await section.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).toBe(dark);

		await section.evaluate((el) => el.removeAttribute('data-theme'));
		await expect.poll(colour).toBe(light);
		await page.locator('html').evaluate((el) => el.removeAttribute('data-theme'));
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(colour).toBe(dark);
	});
}
