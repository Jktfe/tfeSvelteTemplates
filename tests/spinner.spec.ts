import { expect, test, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

test.beforeEach(async ({ page }) => {
	await standInForAnalytics(page);
	await page.goto('/spinner', { waitUntil: 'networkidle' });
});

const inButton = (page: Page) => page.getByRole('button', { name: /Ask the cat|Asking/ });
const balls = (page: Page) => inButton(page).locator('.balls');

test('it holds its place while waiting to show, so the button does not jump', async ({ page }) => {
	const button = inButton(page);
	await button.click();
	// Freeze the wait part-way, so that a slow computer cannot miss it.
	await button.locator('.balls').evaluate((el) => el.getAnimations().forEach((a) => (a.pause(), (a.currentTime = 100))));
	await expect(balls(page)).toHaveCSS('visibility', 'hidden');
	const before = (await button.boundingBox())!.width;
	await balls(page).evaluate((el) => el.getAnimations().forEach((a) => (a.currentTime = 400)));
	await expect(balls(page)).toHaveCSS('visibility', 'visible');
	expect((await button.boundingBox())!.width).toBe(before);
});

test('the three balls are never on top of one another', async ({ page }) => {
	await inButton(page).click();
	const closest = await balls(page).evaluate((el) => {
		const all = [...el.querySelectorAll<HTMLElement>('.ball')];
		const moving = all.flatMap((ball) => ball.getAnimations());
		moving.forEach((a) => a.pause());
		let least = Infinity;
		for (let t = 0; t <= 1200; t += 25) {
			moving.forEach((a) => (a.currentTime = 1200 + t));
			const at = all.map((ball) => ball.getBoundingClientRect());
			for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
				least = Math.min(least, Math.hypot(at[a].x - at[b].x, at[a].y - at[b].y) / at[a].width);
			}
		}
		return least;
	});
	// Measured in ball-widths, from centre to centre.
	expect(closest).toBeGreaterThan(0.8);
});

test('with less motion the balls stay put', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await inButton(page).click();
	const places = () => balls(page).locator('.ball').evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().x)));
	const first = await places();
	await page.waitForTimeout(450);
	expect(await places()).toEqual(first);
	expect(new Set(first).size).toBe(3);
});

test('a button that already says what it is doing hears nothing extra', async ({ page }) => {
	await inButton(page).click();
	await expect(page.getByRole('button', { name: 'Asking the cat…', exact: true })).toBeVisible();
});

test('the balls can still be seen in high-contrast mode', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to be in high contrast.');
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await inButton(page).click();
	const shot = () => balls(page).screenshot({ animations: 'disabled' });
	await page.waitForTimeout(400);
	const withBalls = await shot();
	await balls(page).evaluate((el) => el.querySelectorAll<HTMLElement>('.ball').forEach((b) => (b.style.display = 'none')));
	expect(withBalls.equals(await shot())).toBe(false);
});

test('pressing Save keeps the keyboard on the button', async ({ page }) => {
	await inButton(page).press('Enter');
	await expect(page.getByRole('button', { name: 'Asking the cat…' })).toBeFocused();
	// A second press while saving starts nothing new, and the first one finishes.
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: /Ask the cat/ })).toBeFocused({ timeout: 6000 });
});

test('a line of text is no taller with a spinner in it', async ({ page }) => {
	await inButton(page).click();
	const heights = await balls(page).evaluate((el) => {
		const line = document.createElement('p');
		line.style.cssText = 'font: 16px/1.2 sans-serif; margin: 0';
		line.textContent = 'Waiting ';
		document.body.append(line);
		const before = line.getBoundingClientRect().height;
		line.append(el.parentElement!.cloneNode(true));
		return [before, line.getBoundingClientRect().height];
	});
	expect(heights[1]).toBe(heights[0]);
});

test('the cat takes its time, and then says no', async ({ page }) => {
	const answer = page.getByRole('status').filter({ hasText: 'The cat said no' });
	await expect(answer).toHaveCount(0);
	await inButton(page).click();
	await expect(answer).toBeVisible({ timeout: 6000 });
});
