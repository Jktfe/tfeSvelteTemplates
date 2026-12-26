import { expect, test, type Page, type Locator } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/ratingstars', { waitUntil: 'networkidle' });
});

const box = (page: Page) => page.getByRole('group', { name: 'Rate this box' });
const star = (group: Locator, n: number) => group.locator('label').nth(n - 1);
/** How many stars are solid. */
const solid = (group: Locator) =>
	group.locator('label path').evaluateAll((all) => all.filter((p) => getComputedStyle(p).fill !== 'none').length);
const clear = (group: Locator) => group.getByRole('button', { name: 'Clear' });

test('pressing a star fills it and the ones before, and Clear takes it back', async ({ page }) => {
	const group = box(page);
	await expect.poll(() => solid(group)).toBe(0);
	await expect(clear(group)).toBeHidden();
	await star(group, 4).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => solid(group)).toBe(4);
	await clear(group).press('Enter');
	await expect.poll(() => solid(group)).toBe(0);
	await expect(group.getByRole('radio', { name: '1 star' })).toBeFocused();
});

test('pointing at two when four is chosen shows two', async ({ page, isMobile, hasTouch }) => {
	test.skip(isMobile || !!hasTouch, 'needs a mouse');
	const group = box(page);
	await star(group, 4).click();
	await star(group, 2).hover();
	await expect.poll(() => solid(group)).toBe(2);
	await page.mouse.move(0, 0);
	await expect.poll(() => solid(group)).toBe(4);
});

test('the keyboard can choose', async ({ page }) => {
	const group = box(page);
	await group.getByRole('radio', { name: '1 star' }).press('Space');
	await page.keyboard.press('ArrowRight');
	await expect(group.getByRole('radio', { name: '2 stars' })).toBeChecked();
	await expect.poll(() => solid(group)).toBe(2);
});

test('every star is big enough for a finger, and Clear does not move anything', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const group = box(page);
	const sizes = await group.locator('label').evaluateAll((all) => all.map((l) => Math.min(l.getBoundingClientRect().width, l.getBoundingClientRect().height)));
	expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
	const before = await group.boundingBox();
	await star(group, 3).click();
	expect((await group.boundingBox())!.height).toBe(before!.height);
});

test('ten stars fit a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const right = await page.getByRole('group', { name: 'Smugness out of ten' }).locator('label').evaluateAll((all) => Math.max(...all.map((l) => l.getBoundingClientRect().right)));
	expect(right).toBeLessThanOrEqual(320);
});

test('the form reset goes back to the start', async ({ page }) => {
	const group = box(page);
	await star(group, 5).click();
	await page.getByRole('button', { name: 'Start again' }).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => solid(group)).toBe(0);
});

test('a part star fills from the start of the line, in either direction', async ({ page }) => {
	const picture = page.getByRole('img', { name: 'Shoe box: 4.3 out of 5' });
	const edges = () =>
		picture.evaluate((el) => {
			const [all, full] = [...el.children].map((c) => c.getBoundingClientRect());
			return { left: Math.round(full.left - all.left), right: Math.round(all.right - full.right), share: full.width / all.width };
		});
	const leftToRight = await edges();
	expect(leftToRight.left).toBe(0);
	expect(leftToRight.share).toBeCloseTo(0.88, 2);
	await picture.evaluate((el) => el.setAttribute('dir', 'rtl'));
	expect((await edges()).right).toBe(0);
});

test('solid and outline still differ in high contrast', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'only Chromium can pretend');
	await page.emulateMedia({ forcedColors: 'active' });
	const group = box(page);
	await star(group, 2).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => solid(group)).toBe(2);
	const stroke = await group.locator('path').last().evaluate((p) => getComputedStyle(p).stroke);
	expect(stroke).not.toBe('none');
});

test('stars far down a box that scrolls do not stretch the page', async ({ page }) => {
	const grew = await page.getByRole('group', { name: 'Rate this box' }).evaluate((group) => {
		const before = document.documentElement.scrollHeight;
		const scroller = document.createElement('div');
		scroller.style.cssText = 'height:80px;overflow:auto';
		const spacer = document.createElement('div');
		spacer.style.height = '3000px';
		scroller.append(spacer, group.cloneNode(true));
		document.body.append(scroller); // On the page itself, as the demo's frame would hide the fault.
		return document.documentElement.scrollHeight - before;
	});
	expect(grew).toBeLessThanOrEqual(80);
});

test('a colour set around the stars is used', async ({ page }) => {
	const picture = page.getByRole('img', { name: /Shoe box/ });
	await picture.evaluate((el) => el.parentElement!.style.setProperty('--rating-star-filled', 'rgb(0, 128, 0)'));
	await expect(picture.locator('path').last()).toHaveCSS('fill', 'rgb(0, 128, 0)');
});
