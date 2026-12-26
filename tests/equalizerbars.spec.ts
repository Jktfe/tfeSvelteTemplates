import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('.stage');
const press = (page: Page, name: string) => stage(page).getByRole('button', { name }).click();

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/equalizerbars', { waitUntil: 'networkidle' });
}

/** Watches the big bars for a while, and gives the shortest and tallest that each one gets, from 0 to 1. */
const watch = (page: Page, howLong = 2000) =>
	stage(page).evaluate(async (el, howLong) => {
		const bars = [...el.querySelectorAll('.bars > span')];
		const seen = bars.map(() => ({ shortest: 1, tallest: 0 }));
		const start = performance.now();
		while (performance.now() - start < howLong) {
			await new Promise(requestAnimationFrame);
			bars.forEach((bar, i) => {
				const height = new DOMMatrix(getComputedStyle(bar).transform).d;
				seen[i].shortest = Math.min(seen[i].shortest, height);
				seen[i].tallest = Math.max(seen[i].tallest, height);
			});
		}
		return seen;
	}, howLong);

test('the bars move to the music, and drop when it stops', async ({ page }) => {
	await open(page);
	await press(page, 'Play');
	await expect(stage(page).locator('.dancing')).toHaveCount(0); // It's listening, not just dancing.
	const bars = await watch(page);
	expect(bars.filter(({ shortest, tallest }) => tallest - shortest > 0.3).length).toBeGreaterThan(5);
	expect(bars.map(({ tallest }) => tallest.toFixed(1))).toEqual(bars.map(({ tallest }) => tallest.toFixed(1)).reverse());

	await press(page, 'Stop');
	await page.waitForTimeout(300);
	expect((await watch(page)).every(({ tallest }) => tallest < 0.15)).toBe(true);
});

test('every bar joins in, even the ones at the ends', async ({ page }) => {
	await open(page);
	await press(page, 'Play');
	const bars = await watch(page, 10_000); // The tune goes round about once in this time.
	for (const { shortest, tallest } of bars) expect(tallest - shortest).toBeGreaterThan(0.2);
});

test("if the browser won't let us listen, the music still plays and the bars dance", async ({ page }) => {
	await page.addInitScript(() => (AudioContext.prototype.resume = () => new Promise(() => {})));
	await open(page);
	await press(page, 'Play');
	await expect(stage(page).locator('.dancing')).toHaveCount(1);
	await expect.poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0.5);
	expect((await watch(page)).every(({ shortest, tallest }) => tallest - shortest > 0.3)).toBe(true);
});

test('you can see them, and shush and wake them', async ({ page }) => {
	await open(page);
	const fridge = page.getByRole('listitem').filter({ hasText: 'The fridge' });
	expect((await fridge.locator('.bars').boundingBox())!.width).toBeGreaterThan(20);
	await fridge.getByRole('button', { name: 'Shush: The fridge' }).click();
	await expect(fridge.locator('.dancing')).toHaveCount(0);
	await fridge.getByRole('button', { name: 'Wake: The fridge' }).click();
	await expect(fridge.locator('.dancing')).toHaveCount(1);
});

test('with less motion, they stand still while the music plays', async ({ page }) => {
	await open(page, 'reduce');
	await press(page, 'Play');
	await page.waitForTimeout(500);
	expect((await watch(page)).every(({ shortest, tallest }) => shortest === tallest)).toBe(true);
});

test("it says so when the tune won't load", async ({ page }) => {
	await page.route('**/sample-tune.mp3', (route) => route.abort());
	await open(page);
	await press(page, 'Play');
	await expect(page.getByText("The band didn't turn up.")).toBeVisible();
	await expect(stage(page).locator('.dancing')).toHaveCount(0);
});

test('it fits a small phone with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	const room = await stage(page).evaluate((el) => el.getBoundingClientRect().right - el.querySelector('.bars')!.getBoundingClientRect().right);
	expect(room).toBeGreaterThanOrEqual(0);
});
