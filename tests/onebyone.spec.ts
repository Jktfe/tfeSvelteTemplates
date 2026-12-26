import { expect, test, type Page } from '@playwright/test';

/** Stops every animation in the menu this many milliseconds after it started, and says how solid each line is. */
const solidAt = (page: Page, ms: number) =>
	page.locator('.menu .one-by-one').evaluate((box, ms) => {
		for (const animation of box.getAnimations({ subtree: true })) {
			animation.pause();
			animation.currentTime = ms;
		}
		return [...box.children].map((child) => Number(getComputedStyle(child).opacity));
	}, ms);

test('the lines come in one after another, from the top', async ({ page }) => {
	await page.goto('/onebyone', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Play the menu again' }).click();

	expect(await solidAt(page, 0)).toEqual([0, 0, 0, 0, 0, 0]);

	const halfway = await solidAt(page, 500);
	expect(halfway[0]).toBeGreaterThan(halfway[1]);
	expect(halfway[1]).toBeGreaterThan(halfway[2]);
	expect(halfway[2]).toBeGreaterThan(0);
	expect(halfway.slice(3)).toEqual([0, 0, 0]);

	expect(await solidAt(page, 1799)).toEqual([1, 1, 1, 1, 1, expect.closeTo(1, 1)]);
});

test('when it has finished, nothing is left behind', async ({ page }) => {
	await page.goto('/onebyone', { waitUntil: 'networkidle' });
	const box = page.locator('.menu .one-by-one');
	await expect.poll(() => box.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	expect(
		await box.locator('> *').evaluateAll((all) => all.map((el) => {
			const { opacity, filter, translate } = getComputedStyle(el);
			return `${opacity} ${filter} ${translate}`;
		}))
	).toEqual(Array(6).fill('1 none none'));
});

test('with less motion, everything is there from the start', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/onebyone', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Play the menu again' }).click();
	expect(await page.locator('.one-by-one').evaluateAll((all) => all.flatMap((el) => el.getAnimations({ subtree: true })).length)).toBe(0);
	await expect(page.locator('.menu .course').last()).toHaveCSS('opacity', '1');
});

test('nothing spills out sideways', async ({ page }) => {
	await page.goto('/onebyone', { waitUntil: 'networkidle' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('it plays without any JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/onebyone');
	await expect(page.locator('.menu .course').last()).toHaveCSS('animation-name', /one-by-one/);
	await expect(page.locator('.menu .course').last()).toHaveCSS('opacity', '1');
	await context.close();
});
