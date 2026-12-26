import { expect, test, type Locator, type Page } from '@playwright/test';

const go = (page: Page) => page.goto('/neonsign', { waitUntil: 'networkidle' });
const sign = (page: Page, words: string) => page.locator('.cp-demo__shell .neon').filter({ hasText: words });
const lit = (neon: Locator) => neon.evaluate((el) => getComputedStyle(el).color === 'rgb(255, 255, 255)');
const colour = (thing: Locator) => thing.evaluate((el) => getComputedStyle(el).color);

/** Presses the switch every `gap` ms, if there is one, and gives back the times the sign lit up. */
const timesLit = (neon: Locator, ms: number, gap = 0) =>
	neon.evaluate(
		(el, [ms, gap]) =>
			new Promise<number[]>((done) => {
				const button = el.closest('li')!.querySelector('input')!;
				const start = performance.now();
				const times: number[] = [];
				let was = getComputedStyle(el).color === 'rgb(255, 255, 255)';
				let presses = 0;
				(function look(now = performance.now()) {
					if (gap && now - start > presses * gap) {
						presses++;
						button.click();
					}
					const is = getComputedStyle(el).color === 'rgb(255, 255, 255)';
					if (is && !was) times.push(now - start);
					was = is;
					if (now - start < ms) requestAnimationFrame(look);
					else done(times);
				})();
			}),
		[ms, gap]
	);

/** The most times it lit up within any one second. */
const mostInASecond = (times: number[]) => Math.max(0, ...times.map((t) => times.filter((u) => u >= t && u < t + 1000).length));

test('stutters as it comes on, then stays lit', async ({ page }) => {
	await go(page);
	const open = sign(page, 'Open');
	const button = page.getByRole('switch', { name: 'Café sign' });
	await button.uncheck();
	expect(await lit(open)).toBe(false);
	const times = timesLit(open, 2500);
	await button.check();
	expect(await times).toHaveLength(2);
	expect(await lit(open)).toBe(true);
});

test('never flashes more than three times a second, however fast you press', async ({ page }) => {
	await go(page);
	const open = sign(page, 'Open');
	await open.scrollIntoViewIfNeeded();
	for (const gap of [60, 200, 420, 500]) {
		expect(mostInASecond(await timesLit(open, 2500, gap)), `pressing every ${gap}ms`).toBeLessThanOrEqual(3);
	}
});

test('comes on without a stutter for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await go(page);
	const open = sign(page, 'Open');
	expect(await open.evaluate((el) => el.getAnimations().length)).toBe(0);
	expect(await lit(open)).toBe(true);
});

test('a dead letter stays dark until it is mended', async ({ page }) => {
	await go(page);
	const plants = sign(page, 'Fresh plants');
	const dead = plants.locator('.dead');
	await expect.poll(() => lit(plants)).toBe(true);
	expect(await lit(dead)).toBe(false);
	await expect(page.getByRole('img', { name: 'Fresh plants', exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Mend the L' }).click();
	await expect(dead).toHaveCount(0);
});

test('unlit letters can still be read', async ({ page }) => {
	await go(page);
	const contrast = await sign(page, 'Fresh plants').locator('.dead').evaluate((el) => {
		const light = (rgb: string) => {
			const [r, g, b] = rgb.match(/\d+/g)!.map((n) => ((c) => (c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))(+n / 255));
			return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
		};
		return light(getComputedStyle(el).color) / light(getComputedStyle(el.parentElement!).backgroundColor);
	});
	expect(contrast).toBeGreaterThan(4.5);
});

test('a dead letter still looks different in high contrast', async ({ page, browserName }) => {
	test.skip(browserName === 'webkit', 'Safari has no high-contrast mode');
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await go(page);
	const plants = sign(page, 'Fresh plants');
	expect(await colour(plants.locator('.dead'))).not.toBe(await colour(plants));
});

test('a long word stays on its wall, even beside something else', async ({ page }) => {
	await go(page);
	const plants = sign(page, 'Fresh plants');
	const spill = await plants.evaluate((el) => {
		const row = el.parentElement!;
		row.style.cssText = 'display: flex; width: 220px; padding: 0';
		el.lastChild!.textContent = 'antsandmoreplantsandmoreplants';
		return [el.scrollWidth - el.clientWidth, el.getBoundingClientRect().right - row.getBoundingClientRect().right];
	});
	expect(Math.max(...spill)).toBeLessThanOrEqual(1);
});
