import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/tilt3d', { waitUntil: 'networkidle' });
	const tilt = page.locator('.tilt').first();
	await tilt.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return tilt;
}

/** Moves the mouse to a place on the card, from 0 to 1 each way. */
async function point(tilt: Locator, x: number, y: number) {
	const box = (await tilt.boundingBox())!;
	await tilt.page().mouse.move(box.x + x * box.width, box.y + y * box.height);
}

const transform = (tilt: Locator) => tilt.locator('.tfe-tilt-card').evaluate((el) => getComputedStyle(el).transform);

/** Watches the card on every frame. Gives how far it turned left or right, in degrees. */
function watch(tilt: Locator, ms: number) {
	return tilt.locator('.tfe-tilt-card').evaluate(
		(card, ms) =>
			new Promise<number[]>((done) => {
				const angles: number[] = [];
				const start = performance.now();
				const look = () => {
					const m = new DOMMatrix(getComputedStyle(card).transform);
					angles.push((Math.atan2(-m.m13, Math.hypot(m.m11, m.m12)) * 180) / Math.PI);
					if (performance.now() - start < ms) requestAnimationFrame(look);
					else done(angles);
				};
				look();
			}),
		ms
	);
}

/**
 * Stops the card's next move halfway through, and gives how far it had turned by then.
 * It doesn't count frames, because a busy computer draws fewer of them.
 */
function halfway(tilt: Locator) {
	return tilt.locator('.tfe-tilt-card').evaluate(
		(card) =>
			new Promise<number>((done, fail) => {
				setTimeout(() => fail(new Error('The card jumped there without easing')), 3000);
				card.addEventListener('transitionrun', (event) => {
					if (event.target !== card) return; // That was the light.
					const [move] = card.getAnimations();
					move.pause();
					move.currentTime = Number(move.effect!.getTiming().duration) / 2;
					const m = new DOMMatrix(getComputedStyle(card).transform);
					done((Math.atan2(-m.m13, Math.hypot(m.m11, m.m12)) * 180) / Math.PI);
					move.play();
				}, { once: true });
			})
	);
}

test('it eases in, follows the pointer, and settles back flat', async ({ page }) => {
	const tilt = await open(page);
	const angle = async () => (await watch(tilt, 0)).at(-1)!;

	const arriving = halfway(tilt);
	await page.waitForTimeout(100); // Let it start listening.
	await point(tilt, 0.98, 0.5);
	const partway = await arriving;
	expect(partway).toBeGreaterThan(1);
	expect(partway).toBeLessThan(14);
	await expect.poll(angle).toBeCloseTo(15.4, 0); // The demo's 16 degrees, nearly at the edge.

	await point(tilt, 0.02, 0.5);
	await expect.poll(angle).toBeCloseTo(-15.4, 0);

	const leaving = halfway(tilt);
	await page.waitForTimeout(100);
	await page.mouse.move(1, 1);
	const settling = await leaving;
	expect(settling).toBeLessThan(-1);
	expect(settling).toBeGreaterThan(-14);
	await expect.poll(() => transform(tilt)).toBe('none');
});

test('the light has the same corners as the card, and lets clicks through', async ({ page }) => {
	const tilt = await open(page);
	await point(tilt, 0.1, 0.1);
	const glare = tilt.locator('.glare');
	await expect(glare).toHaveCSS('opacity', '1');
	const corners = await tilt.locator('article').evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
	expect(corners).not.toBe('0px');
	await expect(glare).toHaveCSS('border-top-left-radius', corners);
	await expect(glare).toHaveCSS('pointer-events', 'none');
});

test('cards in a row are the same height', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await open(page);
	const heights = await page.locator('.tilt article').evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)));
	expect(heights).toHaveLength(3);
	expect(new Set(heights).size).toBe(1);
});

test('on its own, it is only as wide as the card', async ({ page }) => {
	const tilt = await open(page);
	const sizes = await tilt.evaluate((el) => {
		const place = document.createElement('div');
		place.style.cssText = 'width: 280px';
		document.querySelector('.t3-demo')!.append(place);
		place.append(el);
		const article = el.querySelector('article')!;
		const widths = ['120px', '900px'].map((width) => {
			article.style.cssText += `width: ${width}; max-width: 100%; box-sizing: border-box`;
			return Math.round(el.getBoundingClientRect().width);
		});
		return widths;
	});
	expect(sizes).toEqual([120, 280]);
});

test('with less motion, nothing moves', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const tilt = await open(page);
	await point(tilt, 0.1, 0.1);
	await page.waitForTimeout(300);
	expect(await transform(tilt)).toBe('none');
	await expect(tilt.locator('.glare')).toHaveCSS('opacity', '0');
});

test('on a phone, scrolling past does not move the card', async ({ browser, browserName }) => {
	test.skip(browserName !== 'chromium', 'only Chromium lets a test swipe');
	const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
	const page = await context.newPage();
	const tilt = await open(page);
	const box = (await tilt.boundingBox())!;
	const cdp = await context.newCDPSession(page);
	const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', up = 0) =>
		cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + 30, y: box.y + box.height * 0.7 - up }] });

	const before = await page.evaluate(() => scrollY);
	const angles = watch(tilt, 800);
	await touch('touchStart');
	for (let up = 14; up <= 140; up += 14) await touch('touchMove', up);
	await touch('touchEnd');
	expect((await angles).every((angle) => angle === 0)).toBe(true);
	expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);

	await tilt.tap();
	await page.waitForTimeout(200);
	expect(await transform(tilt)).toBe('none');
	await context.close();
});

test('nothing runs off the side of a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const tilt = await open(page);
	await point(tilt, 0.95, 0.9);
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
