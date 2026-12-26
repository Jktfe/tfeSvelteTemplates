import { expect, test } from '@playwright/test';

const examples = [
	['liquidglasscard', '.liquid-surface', 'backgroundColor'],
	['magiccard', 'section:not(.museum) > .cards > .magic-card', 'color'],
	['xraytext', 'li .xray', 'color'],
	['wavetext', '.wtd-link .wave', 'color'],
	['animated-text', '.atd-plain button', 'color'],
	['codeblock', '.codeblock.theme-auto', 'backgroundColor']
] as const;

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows page, section and system themes`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const section = page.locator('.cp-demo__shell').filter({ has: page.locator(selector) }).first();
		const target = section.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();
		await toggle.click();
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();
		expect([light, dark]).not.toContain('rgba(0, 0, 0, 0)');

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

for (const [route, selector] of [
	['holocard', '.holo'],
	['glitchtext', '.glitch'],
	['codeblock', '.variant-terminal']
]) {
	test(`${route} keeps its effect palette when the page changes`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		const target = demo.locator(selector).first();
		const palette = () => target.evaluate((el) => {
			const style = getComputedStyle(el);
			if (el.matches('.glitch')) return style.getPropertyValue('--color-1');
			if (el.matches('.holo')) return style.getPropertyValue('--holo-sheen-rgb');
			return style.backgroundColor;
		});
		const original = await palette();
		expect(original.trim()).not.toBe('');
		await page.getByRole('button', { name: 'Switch to dark theme' }).click();
		await expect.poll(palette).toBe(original);
	});
}
