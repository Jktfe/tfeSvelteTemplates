import { expect, test, type Page } from '@playwright/test';

const chart = (page: Page, name: string) => page.getByRole('figure', { name });
const cats = 'Pointless trips to the door';
const vet = 'Vet bills, according to Toast';

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/barchart', { waitUntil: 'networkidle' });
});

test('the bars are there without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/barchart');
	// Friday is 9 out of 10, on a chart that's 260px tall.
	await expect.poll(async () => (await chart(page, cats).locator('.bar').nth(8).boundingBox())!.height).toBeCloseTo(234, 0);
	await context.close();
});

test('a tap or the keyboard shows the full name, inside the chart', async ({ page, hasTouch }) => {
	const bills = chart(page, vet);
	for (const [i, month] of [[0, 'January'], [4, 'May'], [11, 'December']] as const) {
		const column = bills.locator('.column').nth(i);
		if (hasTouch) await column.tap();
		else await column.focus();
		const tip = bills.locator('.tip:visible');
		await expect(tip).toHaveCount(1);
		await expect(tip).toContainText(month);
		await expect(tip).toContainText('£');
		expect(await tip.evaluate((el) => {
			// The figure is the part people can see. Bars that scroll can be wider.
			const seen = el.closest('figure')!.getBoundingClientRect();
			const box = el.getBoundingClientRect();
			return box.left >= seen.left - 1 && box.right <= seen.right + 1 && box.top >= seen.top;
		})).toBe(true);
	}
	// Tapping somewhere else puts it away.
	const other = page.getByRole('button', { name: 'Together' });
	if (hasTouch) await other.tap();
	else await other.focus();
	await expect(bills.locator('.tip:visible')).toHaveCount(0);
});

test('nothing scrolls up and down inside a chart, even with a very tall tip', async ({ page }) => {
	const tin = chart(page, 'Biscuits put in and taken out');
	const hidden = () => page.locator('.bar-chart, .bar-chart *').evaluateAll((all) => all.filter((el) => {
		if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
		el.scrollTop = 50;
		return el.scrollTop > 0;
	}).map((el) => el.className));
	expect(await hidden()).toEqual([]);
	await tin.locator('.column').last().focus();
	await tin.locator('.tip:visible').evaluate((el) => {
		el.style.height = '400px';
	});
	expect(await hidden()).toEqual([]);
});

test('the numbers beside the lines stay put while the bars scroll', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	const bills = chart(page, vet);
	const before = (await bills.locator('.ticks').boundingBox())!.x;
	await bills.locator('.column').last().focus();
	await expect(bills.locator('.column').last()).toBeInViewport({ ratio: 0.99 });
	expect((await bills.locator('.ticks').boundingBox())!.x).toBe(before);
});

test('Tab stops once at each column, and never at a bar', async ({ page }) => {
	await expect(chart(page, cats).locator('[tabindex]')).toHaveCount(5);
	await expect(chart(page, cats).locator('.bar[tabindex]')).toHaveCount(0);
});

test('long numbers all show, or none do, and none are cut', async ({ page }) => {
	const numbers = chart(page, vet).locator('.number');
	const look = () => numbers.evaluateAll((all) => all.map((box) => {
		const frame = box.getBoundingClientRect();
		const range = document.createRange();
		range.selectNodeContents(box.querySelector('span')!.firstChild!);
		const words = range.getBoundingClientRect();
		if (words.top >= frame.bottom - 1) return 'hidden';
		return words.left >= frame.left - 1 && words.right <= frame.right + 1 ? 'whole' : 'cut';
	}));
	expect(new Set(await look())).toEqual(new Set(['hidden']));
	// Give the chart plenty of room, and they come back.
	await chart(page, vet).evaluate((el) => {
		el.style.width = '1400px';
	});
	expect(new Set(await look())).toEqual(new Set(['whole']));
});

test('minus numbers hang below the line', async ({ page }) => {
	const tin = chart(page, 'Biscuits put in and taken out');
	const zero = (await tin.locator('.zero').boundingBox())!.y;
	const monday = (await tin.locator('.bar').nth(0).boundingBox())!;
	const friday = (await tin.locator('.bar').nth(4).boundingBox())!;
	expect(Math.abs(monday.y + monday.height - zero)).toBeLessThan(1.5);
	expect(Math.abs(friday.y - zero)).toBeLessThan(1.5);
	expect(friday.height / monday.height).toBeCloseTo(9 / 6, 1);
	// The lowest number doesn't touch the names.
	const number = (await tin.locator('.number').nth(4).boundingBox())!;
	const name = (await tin.locator('.caption').nth(4).boundingBox())!;
	expect(number.y + number.height).toBeLessThanOrEqual(name.y + 1);
});

test('stacked bars stand on each other', async ({ page }) => {
	await page.getByRole('button', { name: 'Together' }).click();
	const bars = chart(page, cats).locator('.bar');
	const gap = async () => {
		const [pickle, toast] = [(await bars.nth(0).boundingBox())!, (await bars.nth(1).boundingBox())!];
		return Math.abs(toast.y + toast.height - pickle.y) + Math.abs(toast.x - pickle.x);
	};
	await expect.poll(gap).toBeLessThan(1);
	await expect(chart(page, cats).locator('.number:visible')).toHaveCount(10);
});

test('captions keep to their own space, and the page never scrolls sideways', async ({ page }) => {
	for (const width of [320, 390, 1280]) {
		await page.setViewportSize({ width, height: 844 });
		const captions = chart(page, cats).locator('.caption');
		await expect.poll(() => captions.evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)).toBe(0);
		expect(await chart(page, vet).locator('.caption').evaluateAll((all) => all.every((el, i) =>
			!i || all[i - 1].getBoundingClientRect().right <= el.getBoundingClientRect().left + 1))).toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
});

test('a light section stays light on a dark page', async ({ page }) => {
	const figure = chart(page, cats);
	await figure.evaluate((el) => {
		document.documentElement.dataset.theme = 'dark';
		el.parentElement!.dataset.theme = 'light';
	});
	await expect(figure).toHaveCSS('color-scheme', 'light');
});
