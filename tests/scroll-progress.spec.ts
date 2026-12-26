import { expect, test, type Locator, type Page } from '@playwright/test';

/** Switches off the CSS feature, so the script for older browsers runs. */
const pretendOlder = (page: Page) =>
	page.addInitScript(() => {
		CSS.supports = () => false;
		document.addEventListener('DOMContentLoaded', () => {
			document.head.insertAdjacentHTML('beforeend', '<style>.bar { animation: none !important }</style>');
		});
	});

async function open(page: Page) {
	await page.goto('/scrollprogressbar', { waitUntil: 'networkidle' });
	return { pageBar: page.locator('.bar.page'), box: page.locator('.spb-box'), boxBar: page.locator('.bar.box') };
}

/** How much of the bar can be seen, from 0 to 1. */
const filled = (bar: Locator) =>
	bar.evaluate((el) => {
		const hidden = /inset\(\S+ (calc\(.*?\)|[\d.]+(?:%|px))/.exec(getComputedStyle(el).clipPath)![1];
		const numbers = hidden.match(/[\d.]+/g)!.map(Number);
		// An older browser's value stays as "calc(100% - 50%)".
		return 1 - (numbers.length > 1 ? numbers[0] - numbers[1] : numbers[0]) / 100;
	});

const scrollPage = (page: Page, share: number) =>
	page.evaluate((share) => {
		const { scrollHeight, clientHeight } = document.documentElement;
		window.scrollTo({ top: (scrollHeight - clientHeight) * share, behavior: 'instant' });
	}, share);

for (const browser of ['this browser', 'an older browser'] as const) {
	test(`follows the page and the box in ${browser}`, async ({ page }) => {
		if (browser === 'an older browser') await pretendOlder(page);
		const { pageBar, box, boxBar } = await open(page);
		for (const share of [0, 0.5, 1, 0.25]) {
			await scrollPage(page, share);
			await expect.poll(() => filled(pageBar)).toBeCloseTo(share, 1);
			await box.evaluate((el, share) => (el.scrollTop = (el.scrollHeight - el.clientHeight) * share), share);
			await expect.poll(() => filled(boxBar)).toBeCloseTo(share, 1);
		}
	});

	test(`keeps up when the page and the box grow, without a scroll, in ${browser}`, async ({ page }) => {
		if (browser === 'an older browser') await pretendOlder(page);
		const { pageBar, box, boxBar } = await open(page);
		// Halfway, but keep the growth below what's on screen, so nothing scrolls by itself.
		await box.evaluate((el) => (el.scrollTop = (el.scrollHeight - el.clientHeight) / 2));
		await scrollPage(page, 0.5);
		await expect.poll(() => filled(boxBar)).toBeCloseTo(0.5, 1);
		const share = (el: Element) => el.scrollTop / (el.scrollHeight - el.clientHeight);
		await box.locator('.spb-story').evaluate((el) => (el.style.paddingBottom = '2000px'));
		await page.evaluate(() => (document.body.style.paddingBottom = '6000px'));
		const [pageShare, boxShare] = [await page.locator('html').evaluate(share), await box.evaluate(share)];
		expect(pageShare).toBeLessThan(0.45);
		expect(boxShare).toBeLessThan(0.3);
		await expect.poll(() => filled(pageBar)).toBeCloseTo(pageShare, 1);
		await expect.poll(() => filled(boxBar)).toBeCloseTo(boxShare, 1);
	});
}

test('sits on the right edge, and never blocks a click', async ({ page }) => {
	const { pageBar } = await open(page);
	const height = page.viewportSize()!.height;
	expect((await pageBar.boundingBox())!.y).toBe(0);
	await page.getByLabel('Bottom').check();
	const bar = (await pageBar.boundingBox())!;
	expect(bar.y + bar.height).toBeCloseTo(height, 0);
	await expect(pageBar).toHaveCSS('pointer-events', 'none');
});

test('stays at the top of its box, without pushing the words down', async ({ page }) => {
	const { box, boxBar } = await open(page);
	const top = async () => (await boxBar.boundingBox())!.y - (await box.boundingBox())!.y;
	const story = (await box.locator('.spb-story').boundingBox())!.y - (await box.boundingBox())!.y;
	expect(story).toBeLessThanOrEqual(2);
	expect(await top()).toBeLessThanOrEqual(2);
	await box.evaluate((el) => (el.scrollTop = 200));
	expect(await top()).toBeLessThanOrEqual(2);
});

test('keeps its thickness when the box is a flex column', async ({ page }) => {
	const { box, boxBar } = await open(page);
	await box.evaluate((el) => (el.style.cssText = 'display: flex; flex-direction: column'));
	await box.locator('.spb-story').evaluate((el) => (el.style.flex = '1 0 2000px'));
	expect((await boxBar.boundingBox())!.height).toBe(6);
});

test('stays empty when there is nothing to scroll', async ({ page }) => {
	const { pageBar } = await open(page);
	await page.addStyleTag({ content: 'body { height: 100vh; overflow: hidden } html { overflow: hidden; height: 100vh }' });
	await page.evaluate(() => {
		const bar = document.querySelector('.bar.page')!;
		document.body.replaceChildren(bar);
	});
	await expect.poll(() => filled(pageBar)).toBe(0);
});

test('fills from the right when the page reads from right to left', async ({ page }) => {
	const { pageBar } = await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	await expect(pageBar).toHaveCSS('scale', '-1 1');
});

test('keeps up when only the window changes height, in an older browser', async ({ page }) => {
	await pretendOlder(page);
	await page.setViewportSize({ width: 800, height: 500 });
	const { pageBar } = await open(page);
	await page.evaluate(() => {
		document.body.replaceChildren(document.querySelector('.bar.page')!);
		document.body.style.cssText = 'height: 1200px; min-height: 0; margin: 0';
	});
	await scrollPage(page, 0.5);
	await expect.poll(() => filled(pageBar)).toBeCloseTo(0.5, 1);
	await page.setViewportSize({ width: 800, height: 800 });
	const share = await page.locator('html').evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
	expect(share).toBeGreaterThan(0.8);
	await expect.poll(() => filled(pageBar)).toBeCloseTo(share, 1);
});
