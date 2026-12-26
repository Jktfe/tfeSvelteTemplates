import { expect, test, type Page } from '@playwright/test';

const opacities = (page: Page) =>
	page.locator('.walk .stop').evaluateAll((stops) => stops.map((stop) => Number(getComputedStyle(stop).opacity)));

const scrollWalk = (page: Page, to: 'start' | 'end') =>
	page.locator('.walk').evaluate((walk, end) => walk.scrollTo(0, end ? walk.scrollHeight : 0), to === 'end');

test('stops appear as you scroll, and the last one always finishes', async ({ page }) => {
	await page.goto('/scrollreveal');
	const supported = await page.evaluate(() => CSS.supports('animation-timeline', 'view()'));
	test.skip(!supported, 'This browser shows the content without animation.');

	await expect.poll(async () => (await opacities(page)).at(-1)).toBe(0);
	await scrollWalk(page, 'end');
	await expect.poll(async () => (await opacities(page)).at(-1)).toBe(1);
	await scrollWalk(page, 'start');
	await expect.poll(async () => (await opacities(page)).at(-1)).toBe(0);
});

test('reduced motion shows everything straight away', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/scrollreveal');
	expect(new Set(await opacities(page))).toEqual(new Set([1]));
});

test('even the largest stagger leaves nothing hidden at the end', async ({ page }) => {
	await page.goto('/scrollreveal');
	await page.locator('.scroll-reveal').evaluate((wrapper: HTMLElement) => wrapper.style.setProperty('--stagger', '30%'));
	await scrollWalk(page, 'end');
	await expect.poll(async () => Math.min(...(await opacities(page)))).toBe(1);
});
