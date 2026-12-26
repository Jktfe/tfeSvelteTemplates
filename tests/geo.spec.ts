import { expect, test } from '@playwright/test';
import { standInForAnalytics } from './analytics';

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await page.goto('/geo', { waitUntil: 'networkidle' });
	await page.addStyleTag({ content: `
		.survey {
			--ring: red; --accent: blue; --border: grey; --card: pink;
			--muted: silver; --primary: purple; --input: orange; --background: green;
		}` });
	await expect(page.locator('.geo-map svg')).toBeVisible();
});

for (const mode of ['regions', 'bubbles', 'spikes']) {
	test(mode + ' supports shape and row selection with app colours', async ({ page, hasTouch }) => {
		await page.locator('.survey [role=group] button', { hasText: mode }).click();
		const map = page.locator('.geo-map');
		await expect(map.locator('[data-place]')).toHaveCount(9);
		const west = mode === 'regions';
		const mark = map.locator(west ? '[data-place="4"]' : '[data-place="1"] .mark');
		const box = await mark.boundingBox();
		expect(box?.width).toBeGreaterThan(3);
		await mark.scrollIntoViewIfNeeded();
		if (hasTouch) await mark.tap();
		else await mark.click();
		await expect(map.getByRole('status')).toContainText(west ? 'West Midlands · 31' : 'Birmingham · 35');
		await expect(map.getByRole('button', { pressed: true })).toHaveCount(1);
		const zero = map.getByRole('button', { name: 'London 0' });
		expect((await zero.boundingBox())?.height).toBeGreaterThanOrEqual(44);
		await zero.focus();
		await page.keyboard.press('Enter');
		await expect(zero).toHaveAttribute('aria-pressed', 'true');
		await expect(map.getByRole('status')).toHaveText('London · 0');
		const missing = map.getByRole('button', { name: /No data/ });
		await missing.focus();
		await page.keyboard.press('Space');
		await expect(map.getByRole('status')).toContainText('No data');
		await expect(map.locator('.geo-chosen')).toBeVisible();
		await expect(page.locator('.credit')).toContainText('Contains OS data');
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
	});
}

test('Tab reaches the list once and focus uses the text colour in either theme', async ({ page, browserName }) => {
	const map = page.locator('.geo-map');
	await page.locator('.survey [role=group] button').last().focus();
	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	const first = map.getByRole('button').first();
	await expect(first).toBeFocused();
	for (const theme of ['light', 'dark']) {
		await page.locator('html').evaluate((html, value) => html.dataset.theme = value, theme);
		await expect.poll(() => first.evaluate(el => {
			const css = getComputedStyle(el);
			return css.outlineStyle === 'solid' && css.outlineColor === css.color;
		})).toBe(true);
	}
	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	await expect(map.getByRole('button').nth(1)).toBeFocused();
});

test('the section can override the page colour scheme', async ({ page }) => {
	const map = page.locator('.geo-map');
	for (const [outer, inner] of [['light', 'dark'], ['dark', 'light']]) {
		await page.locator('html').evaluate((el, value) => el.dataset.theme = value, outer);
		await page.locator('.survey').evaluate((el, value) => el.dataset.theme = value, inner);
		expect(await map.evaluate(el => getComputedStyle(el).colorScheme)).toBe(inner);
	}
});

test('Yorkshire gets a shaped border without a Tailwind outline box', async ({ page }) => {
	const map = page.locator('.geo-map');
	await map.getByRole('button', { name: /Yorkshire/ }).click();
	await expect(map.locator('svg path').last()).toHaveCSS('outline-style', 'none');
});

test('the map stays in view beside a long list', async ({ page }) => {
	const map = page.locator('.geo-map');
	const wide = await map.evaluate(el => el.clientWidth >= 608);
	await map.locator('ul').evaluate(list => {
		while (list.childElementCount < 200) list.append(list.children[0].cloneNode(true));
	});
	const plot = map.locator('svg');
	expect((await plot.boundingBox())!.y - (await map.boundingBox())!.y).toBeLessThan(100);
	if (wide) {
		await map.locator('li').nth(100).evaluate(el => el.scrollIntoView());
		await expect(plot).toBeInViewport();
	} else {
		expect((await map.locator('ul').boundingBox())!.y).toBeGreaterThan((await plot.boundingBox())!.y);
	}
});

test('forced colours preserve the key and a mark on the chosen button', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Forced colours emulation in Chromium');
	await page.emulateMedia({ forcedColors: 'active' });
	await expect(page.locator('.survey [role=group] [aria-pressed=true]')).toHaveCSS('text-decoration-line', 'underline');
	const map = page.locator('.geo-map');
	await map.getByRole('button').first().click();
	await expect(map.locator('.key span')).not.toHaveCSS('background-image', 'none');
	await expect(map.getByRole('button', { pressed: true })).toHaveCSS('border-inline-start-width', '4px');
});

test('choosing Yorkshire leaves every row in place at 320px', async ({ page }) => {
	await page.setViewportSize({width: 320, height: 800});
	const map = page.locator('.geo-map');
	const positions = () => map.locator('button').evaluateAll(buttons => buttons.map(button => {
		if (!(button instanceof HTMLButtonElement)) throw new Error("Expected a place button");
		const text = document.createRange();
		text.selectNodeContents(button.firstChild!);
		return [text.getBoundingClientRect().left, button.offsetTop, button.offsetHeight];
	}));
	const before = await positions();
	await map.getByRole('button', { name: /Yorkshire/ }).click();
	expect(await positions()).toEqual(before);
});
