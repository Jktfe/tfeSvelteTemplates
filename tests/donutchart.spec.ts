import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/donutchart', { waitUntil: 'networkidle' });
});

const chart = (page: Page) => page.locator('.chart-story .donut').first();
const faded = (page: Page) =>
	chart(page)
		.locator('.slice')
		.evaluateAll((all) => all.filter((el) => Number(getComputedStyle(el).opacity) < 1).length);

test('pointing at a row lights its slice, and pointing at a slice lights its row', async ({ page }) => {
	test.skip(!(await page.evaluate(() => matchMedia('(hover: hover)').matches)), 'There is no mouse here.');
	await chart(page).locator('li').nth(1).hover();
	expect(await faded(page)).toBe(3);
	await expect(chart(page).locator('.slice').nth(1)).toHaveCSS('opacity', '1');
	// The first slice starts at the top, so this is on it.
	const box = (await chart(page).locator('svg').boundingBox())!;
	await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.2);
	await expect(chart(page).locator('li.lit')).toContainText('Under the sofa');
	await page.mouse.move(0, 0);
	expect(await faded(page)).toBe(0);
});

test('a tap leaves nothing lit or faded', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ hasTouch: true, isMobile: true, baseURL, viewport: { width: 375, height: 700 } });
	const page = await context.newPage();
	await page.goto('/donutchart', { waitUntil: 'networkidle' });
	if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches))) {
		await chart(page).locator('li').first().tap();
		expect(await faded(page)).toBe(0);
		await expect(chart(page).locator('li').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	}
	await context.close();
});

test('nothing sticks out, even in a narrow box with big text', async ({ page }) => {
	for (const size of ['100%', '200%']) {
		await page.locator('html').evaluate((el, s) => (el.style.fontSize = s), size);
		const out = await chart(page).evaluate((el) => {
			(el as HTMLElement).style.width = '260px';
			const right = el.getBoundingClientRect().right;
			return [...el.querySelectorAll('li, li span, .dial, .centre strong')]
				.filter((part) => part.getBoundingClientRect().right > right + 1)
				.map((part) => part.textContent);
		});
		expect(out).toEqual([]);
	}
});

test('a long total stays inside the hole', async ({ page }) => {
	const spare = await chart(page).evaluate((el) => {
		const total = el.querySelector<HTMLElement>('.centre strong')!;
		total.textContent = '12,345,678';
		total.parentElement!.style.setProperty('--letters', '10');
		const ring = el.querySelector('.dial')!.getBoundingClientRect();
		return ring.width * (28 / 42) - total.getBoundingClientRect().width;
	});
	expect(spare).toBeGreaterThan(0);
});

test('has no outline borrowed from the page around it', async ({ page }) => {
	// A class called "ring" once picked up the outline of the same name in Tailwind.
	await expect(chart(page).locator('svg').locator('..')).toHaveCSS('box-shadow', 'none');
});

test('the total is the same colour as the names, not borrowed grey', async ({ page }) => {
	const colour = (selector: string) => chart(page).locator(selector).first().evaluate((el) => getComputedStyle(el).color);
	expect(await colour('.centre strong')).toBe(await colour('.name'));
});

test('the colour squares survive high-contrast mode', async ({ page }) => {
	const square = chart(page).locator('li > span').first();
	const colour = () => square.evaluate((el) => getComputedStyle(el).backgroundColor);
	const before = await colour();
	await page.emulateMedia({ forcedColors: 'active' });
	expect(await colour()).toBe(before);
});

test('draws without any JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/donutchart');
	await expect(chart(page).locator('.slice')).toHaveCount(4);
	await expect(chart(page).locator('li')).toHaveCount(4);
	await expect(chart(page).locator('.centre')).toContainText('20');
	await context.close();
});

test("another app's --ring colour doesn't hide the chart", async ({ page }) => {
	// Lots of apps, shadcn's for one, have a colour called --ring.
	await page.addStyleTag({ content: ':root { --ring: oklch(0.708 0 0); }' });
	expect((await chart(page).locator('svg').boundingBox())!.width).toBeGreaterThan(150);
	await page.addStyleTag({ content: 'body .donut.donut { --dial: 160px; }' });
	expect((await chart(page).locator('svg').boundingBox())!.width).toBe(160);
});
