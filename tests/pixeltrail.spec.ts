import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/pixeltrail', { waitUntil: 'networkidle' });
	const sky = page.locator('.sky');
	await sky.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await sky.boundingBox())!;
	const marks = page.locator('.pixel-trail').first().locator('.trail span');
	return { sky, box, marks };
}

test('the hand leaves a trail, and it all fades away', async ({ page }) => {
	const { box, marks } = await open(page);
	await expect(marks).toHaveCount(0);
	await page.mouse.move(box.x + 20, box.y + 40);
	await page.mouse.move(box.x + 200, box.y + 90, { steps: 10 });
	expect(await marks.count()).toBeGreaterThan(20);
	await expect(marks).toHaveCount(0);
});

test('waving wildly never leaves more than 80 marks', async ({ page }) => {
	const { box, marks } = await open(page);
	let most = 0;
	for (let i = 0; i < 12; i++) {
		await page.mouse.move(box.x + (i % 2 ? 5 : box.width - 5), box.y + 20 + i * 20);
		most = Math.max(most, await marks.count());
	}
	expect(most).toBeGreaterThan(40);
	expect(most).toBeLessThanOrEqual(80);
	await expect(marks).toHaveCount(0);
});

test('a button works with the trail right on top of it, and sparks fly too', async ({ page }) => {
	const { sky, marks } = await open(page);
	const button = sky.getByRole('button');
	const box = (await button.boundingBox())!;
	await page.mouse.move(box.x - 40, box.y + box.height / 2);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
	expect(await marks.count()).toBeGreaterThan(5);
	await page.mouse.down();
	await page.mouse.up();
	await expect(sky.getByRole('status')).toHaveText('You wished for a quiet Monday.');
	await expect(page.locator('.spark')).toHaveCount(14);
	await expect(page.locator('.spark')).toHaveCount(0);
});

test('words underneath can be selected, and only the words', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	const { sky } = await open(page);
	const words = await sky.getByText('The astronomer has gone').evaluate((el) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		const { left, right, top, height } = range.getBoundingClientRect();
		return { left, right, middle: top + height / 2 };
	});
	await page.mouse.move(words.left + 1, words.middle);
	await page.mouse.down();
	await page.mouse.move(words.right - 1, words.middle, { steps: 10 });
	await page.mouse.up();
	expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe('The astronomer has gone to put the kettle on.');
});

test('scrolling under a still hand draws nothing', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	const { box, marks } = await open(page);
	await page.mouse.move(box.x + 100, box.y + 100);
	await page.mouse.move(box.x + 130, box.y + 100, { steps: 3 });
	await expect(marks).toHaveCount(0);
	await page.evaluate(() => {
		const seen = window as unknown as { drawn: number };
		seen.drawn = 0;
		new MutationObserver((changes) => (seen.drawn += changes.flatMap((c) => [...c.addedNodes]).filter((n) => n instanceof HTMLElement).length)).observe(document.querySelector('.trail')!, { childList: true });
	});
	await page.mouse.wheel(0, 60);
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => (window as unknown as { drawn: number }).drawn)).toBe(0);
});

test('a finger scrolls the page as usual, and a sideways swipe draws', async ({ browser, browserName, baseURL }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium lets a test move a pretend finger.');
	const phone = await browser.newContext({ baseURL, viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
	const page = await phone.newPage();
	const { box, marks } = await open(page);
	const finger = await page.context().newCDPSession(page);
	async function swipe(from: [number, number], to: [number, number]) {
		const at = (i: number) => [{ x: from[0] + ((to[0] - from[0]) * i) / 12, y: from[1] + ((to[1] - from[1]) * i) / 12 }];
		await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
		for (let i = 1; i <= 12; i++) {
			await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
			await page.waitForTimeout(16);
		}
	}
	const lift = () => finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

	await swipe([box.x + 30, box.y + 60], [box.x + 230, box.y + 60]);
	expect(await marks.count()).toBeGreaterThan(10);
	await lift();
	await expect(marks).toHaveCount(0);

	const before = await page.evaluate(() => scrollY);
	await swipe([box.x + 60, box.y + 240], [box.x + 60, box.y + 40]);
	await lift();
	expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
	await phone.close();
});

test('nothing is drawn for people who want less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { box, marks } = await open(page);
	await page.mouse.move(box.x + 20, box.y + 40);
	await page.mouse.move(box.x + 200, box.y + 90, { steps: 10 });
	await expect(marks).toHaveCount(0);
});

test('pixels keep their colours in high-contrast mode', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend.');
	await page.emulateMedia({ forcedColors: 'active' });
	await open(page);
	const bread = page.locator('.bread');
	await bread.scrollIntoViewIfNeeded();
	const box = (await bread.boundingBox())!;
	await page.mouse.move(box.x + 20, box.y + 30);
	await page.mouse.move(box.x + 60, box.y + 30);
	const colour = await page.locator('.pixel-trail').nth(1).locator('.trail span').first().evaluate((mark) => getComputedStyle(mark).backgroundColor);
	expect(colour).toBe('rgb(240, 217, 168)');
});
