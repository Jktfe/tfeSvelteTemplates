import { expect, test, type Page } from '@playwright/test';

const row = (page: Page) => page.locator('.tfe-momentum-row');
const status = (page: Page) => page.locator('.tfe-momentum [role="status"]');
const press = (page: Page, name: string) => page.locator('.tfe-momentum').getByRole('button', { name }).click();

/** Opens the page, and finds the middle of the row. */
async function open(page: Page) {
	await page.goto('/momentumslider', { waitUntil: 'networkidle' });
	await row(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await row(page).boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 3, bottom: box.y + box.height };
}

/** How far the picture that's marked as in front is from the middle of the row, in pixels. */
const offCentre = (page: Page) =>
	row(page).evaluate((el) => {
		const middle = (node: Element) => node.getBoundingClientRect().left + node.getBoundingClientRect().width / 2;
		return Math.abs(middle(el.querySelector('[aria-current="true"]')!) - middle(el));
	});

/** Waits until it has settled on a picture. */
async function settled(page: Page, words: string) {
	await expect(status(page)).toHaveText(words);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
}

test('the buttons move one picture at a time, and quick presses all count', async ({ page }) => {
	await open(page);
	await press(page, 'Next');
	await press(page, 'Next');
	await press(page, 'Next');
	await settled(page, 'Head of Sales. 4 of 6');
	await press(page, 'Previous');
	await settled(page, 'Head of Security. 3 of 6');
});

test('it stops at both ends', async ({ page }) => {
	await open(page);
	const next = page.locator('.tfe-momentum').getByRole('button', { name: 'Next' });
	await next.focus();
	for (let i = 0; i < 8; i++) await page.keyboard.press('Enter');
	await settled(page, 'Our Lawyer. 6 of 6');
	await expect(next).toBeFocused();
});

test('the arrow keys scroll it', async ({ page }) => {
	await open(page);
	await row(page).focus();
	await page.keyboard.press('ArrowRight');
	await settled(page, 'Deputy Chair. 2 of 6');
});

test('a mouse can pull it along, and it settles in the middle', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 200, y, { steps: 10 });
	await page.waitForTimeout(150); // They stop before letting go, so it isn't a flick.
	await page.mouse.up();
	await settled(page, 'Deputy Chair. 2 of 6');
});

test('a flick carries on after they let go', async ({ page }) => {
	await expect(async () => {
		const { x, y } = await open(page);
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x - 120, y, { steps: 4 });
		await page.mouse.up();
		// The hand moved it less than half a picture. The rest is momentum.
		await expect(status(page)).not.toHaveText(/ 1 of 6/, { timeout: 500 });
	}).toPass({ timeout: 20_000 });
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
});

test('letting go below the row lets go of the row', async ({ page }) => {
	const { x, y, bottom } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, bottom + 40, { steps: 5 });
	await page.mouse.up();
	await page.mouse.move(x, y);
	await page.mouse.move(x - 150, y, { steps: 5 });
	await settled(page, 'The Chair. 1 of 6');
});

test('press a picture at the side, and it comes to the middle', async ({ page }) => {
	const { y } = await open(page);
	const next = (await row(page).locator('figure').nth(1).boundingBox())!;
	await page.mouse.click(next.x + 8, y); // Only its edge shows on a small phone.
	await settled(page, 'Deputy Chair. 2 of 6');
});

test('the pictures at the side turn, and the one in the middle is flat', async ({ page }) => {
	await open(page);
	test.skip(!(await page.evaluate(() => CSS.supports('view-timeline: --card inline'))), 'They stay flat in this browser');
	const turn = (i: number) =>
		row(page).locator('figure').nth(i).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m13);
	await expect.poll(() => turn(0)).toBeCloseTo(0, 1);
	expect(await turn(1)).toBeGreaterThan(0.2);
	await press(page, 'Next');
	await settled(page, 'Deputy Chair. 2 of 6');
	await expect.poll(() => turn(1)).toBeCloseTo(0, 1);
	expect(await turn(0)).toBeLessThan(-0.2);
});

test('with less motion, it goes straight there and nothing turns', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await press(page, 'Next');
	await page.waitForTimeout(100);
	expect(await offCentre(page)).toBeLessThan(2);
	await expect(row(page).locator('figure').first()).toHaveCSS('transform', 'none');
});

test('a finger swipes it, and can still scroll the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	const swipe = async (dx: number, dy: number) => {
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
		for (let i = 1; i <= 10; i++) {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
			await page.waitForTimeout(16);
		}
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	await swipe(-200, 0);
	await expect(status(page)).not.toHaveText(/ 1 of 6/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
	const before = await page.evaluate(() => scrollY);
	await swipe(0, -150);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
});

/** Presses Next, and waits until it's on its way. */
async function setOff(page: Page) {
	const start = await row(page).evaluate((el) => el.scrollLeft);
	await page.locator('.tfe-momentum').getByRole('button', { name: 'Next' }).evaluate((el: HTMLElement) => el.click());
	await expect.poll(() => row(page).evaluate((el) => el.scrollLeft), { intervals: [10] }).toBeGreaterThan(start + 5);
}

test('a trackpad can catch it while it’s gliding, and take it further', async ({ page, isMobile }) => {
	test.skip(isMobile, 'There is no trackpad');
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await setOff(page);
	for (let i = 0; i < 6; i++) await page.mouse.wheel(200, 0);
	await expect(status(page)).toHaveText(/ [4-6] of 6/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
});

test('a finger can catch it while it’s gliding, and it doesn’t jump', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	const touch = (type: string, ...at: { x: number; y: number }[]) =>
		cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: at });
	await setOff(page);
	await touch('touchStart', { x, y });
	await page.waitForTimeout(50);
	// Write down every place it goes while they pull it.
	await row(page).evaluate((el) => {
		const places: number[] = ((window as unknown as { places: number[] }).places = [el.scrollLeft]);
		el.addEventListener('scroll', () => places.push(el.scrollLeft));
	});
	for (let i = 1; i <= 10; i++) {
		await touch('touchMove', { x: x - i * 40, y });
		await page.waitForTimeout(16);
	}
	const places = await page.evaluate(() => (window as unknown as { places: number[] }).places);
	await touch('touchEnd');
	expect(places.length).toBeGreaterThan(3);
	for (const [i, place] of places.entries()) if (i) expect(place).toBeGreaterThanOrEqual(places[i - 1] - 1);
	await expect(status(page)).toHaveText(/ [3-6] of 6/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
});

test('scrolling the page while it’s gliding doesn’t leave it halfway', async ({ page, browserName, isMobile }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	await setOff(page);
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
	for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 15 }] });
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await settled(page, 'Deputy Chair. 2 of 6');

	if (isMobile) return; // There is no trackpad.
	const again = await open(page);
	await page.mouse.move(again.x, again.y);
	await setOff(page);
	await page.mouse.wheel(1, 100);
	await settled(page, 'Deputy Chair. 2 of 6');
});

test('the arrow keys count while it’s gliding', async ({ page }) => {
	await open(page);
	await row(page).focus();
	await setOff(page);
	await page.keyboard.press('ArrowRight');
	await expect(status(page)).toContainText('3 of 6');
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
	await page.keyboard.press('ArrowLeft');
	await settled(page, 'Deputy Chair. 2 of 6');
});

test('if the page never hears them let go, it doesn’t stick to the mouse', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	// As a right-click menu does.
	await page.evaluate(() => document.addEventListener('pointerup', (event) => event.stopPropagation(), { capture: true, once: true }));
	await page.mouse.up();
	await page.mouse.move(x - 150, y, { steps: 5 });
	await page.waitForTimeout(300);
	await settled(page, 'The Chair. 1 of 6');
});

test('it looks the same on a site that uses everyday names', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const look = () => page.locator('.tfe-momentum').screenshot();
	const before = await look();
	await page.addStyleTag({ content: '.loose, .orange { display: none }' });
	expect((await look()).equals(before)).toBe(true);
});

test('nothing sticks out of a narrow screen, and you can see there’s more', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	const stage = (await page.locator('.cp-demo__shell').boundingBox())!;
	for (const button of await page.locator('.tfe-momentum button').all()) {
		const box = (await button.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(stage.x);
		expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
	}
	const next = (await row(page).locator('figure').nth(1).boundingBox())!;
	const edge = (await row(page).boundingBox())!;
	expect(edge.x + edge.width - next.x).toBeGreaterThan(20);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('it’s a row that scrolls, without buttons', async ({ page }) => {
		await page.goto('/momentumslider');
		await expect(row(page).locator('img')).toHaveCount(6);
		await expect(row(page)).toHaveCSS('overflow-x', 'auto');
		await expect(page.locator('.tfe-momentum-buttons')).toBeHidden();
	});
});
