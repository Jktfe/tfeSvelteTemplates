import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/photocube', { waitUntil: 'networkidle' });
	const cube = page.locator('.photo-cube').first();
	await cube.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return cube;
}

const next = (cube: Locator) => cube.getByRole('button', { name: 'Next picture' });
const previous = (cube: Locator) => cube.getByRole('button', { name: 'Previous picture' });
const angles = (cube: Locator) =>
	cube.locator('ul').evaluate((el) => ['--tip', '--turn'].map((name) => Math.round(parseFloat(el.style.getPropertyValue(name)))));

/** The side that really faces you, from where CSS has put it, and whether it's the right way up. */
const facing = (cube: Locator) =>
	cube.locator('ul').evaluate((ul) => {
		const whole = new DOMMatrix(getComputedStyle(ul.parentElement!).transform).multiply(new DOMMatrix(getComputedStyle(ul).transform));
		const sides = [...ul.children].map((li) => whole.multiply(new DOMMatrix(getComputedStyle(li).transform)));
		const nearest = sides.reduce((best, side, i) => (side.m33 > sides[best].m33 ? i : best), 0);
		return `${nearest + 1} ${sides[nearest].m22 > 0.8 && sides[nearest].m11 > 0.8 ? 'upright' : 'crooked'}`;
	});

/** Drags by a share of the cube's width, a little at a time. */
async function drag(page: Page, cube: Locator, right: number, down: number) {
	const box = (await cube.locator('.window').boundingBox())!;
	const width = await cube.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + right * width, y + down * width, { steps: 8 });
	await page.waitForTimeout(200); // Stop first, so it isn't a flick.
	await page.mouse.up();
}

test('the buttons visit all six sides, and each one is the right way up', async ({ page }) => {
	const cube = await open(page);
	for (const n of [2, 3, 4, 5, 6, 1]) {
		await next(cube).click();
		await expect(cube.getByRole('status')).toContainText(`${n} of 6`);
		await expect.poll(() => facing(cube)).toBe(`${n} upright`);
	}
	await previous(cube).click();
	await expect.poll(() => facing(cube)).toBe('6 upright');
});

test('the words match the picture at the front', async ({ page }) => {
	const cube = await open(page);
	await expect(cube.getByRole('status')).toContainText('Day 1. Found the sea.');
	await next(cube).click();
	await expect(cube.getByRole('status')).toContainText('Day 2. Lost the sea.');
});

test('it takes the shorter way round', async ({ page }) => {
	const cube = await open(page);
	for (let i = 0; i < 3; i++) await next(cube).click();
	expect(await angles(cube)).toEqual([0, -270]);
	await cube.locator('img').first().dispatchEvent('click'); // The front is one turn away, not three.
	expect(await angles(cube)).toEqual([0, -360]);
});

test('dragging turns it any way, and it settles upright', async ({ page }) => {
	const cube = await open(page);
	await drag(page, cube, -0.8, 0);
	await expect.poll(() => facing(cube)).toBe('2 upright');
	await drag(page, cube, 0.3, 0); // Not far enough, so it goes back.
	await expect.poll(() => facing(cube)).toBe('2 upright');
	await drag(page, cube, 0, 0.8); // Down, to see the top.
	await expect.poll(() => facing(cube)).toBe('5 upright');
	await expect(cube.getByRole('status')).toContainText('5 of 6');
	await drag(page, cube, 0, 1); // It can't go past the top.
	await expect.poll(() => facing(cube)).toBe('5 upright');
});

test('pressing the top brings it to the front', async ({ page, browserName }) => {
	test.skip(browserName === 'webkit', "our test WebKit can't draw 3D");
	const cube = await open(page);
	const spot = await cube.evaluate((el) => {
		const box = el.querySelector('.window')!.getBoundingClientRect();
		const x = box.left + box.width / 2;
		for (let y = box.top; y < box.bottom; y += 3) {
			const under = document.elementFromPoint(x, y);
			if (under instanceof HTMLImageElement && under.alt.startsWith('Day 5')) return { x, y };
		}
	});
	expect(spot).toBeTruthy();
	await page.mouse.click(spot!.x, spot!.y);
	await expect.poll(() => facing(cube)).toBe('5 upright');
});

test('letting go outside ends the drag', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	const cube = await open(page);
	const box = (await cube.locator('.window').boundingBox())!;
	const x = box.x + box.width / 2;
	await page.mouse.move(x, box.y + 1);
	await page.mouse.down();
	await page.mouse.move(x, box.y - 30); // Out in one go, so it never becomes a drag.
	await page.mouse.up();
	await page.mouse.move(x, box.y + 40);
	await page.mouse.move(x + 100, box.y + 40, { steps: 5 });
	expect(await angles(cube)).toEqual([0, 0]);
});

test('it turns smoothly', async ({ page }) => {
	const cube = await open(page);
	const steps = await cube.evaluate(async (el) => {
		const ul = el.querySelector('ul')!;
		(el.querySelector('[aria-label="Next picture"]') as HTMLElement).click();
		const seen = new Set<string>();
		const start = performance.now();
		while (performance.now() - start < 500) {
			await new Promise(requestAnimationFrame);
			seen.add(getComputedStyle(ul).transform);
		}
		return seen.size;
	});
	expect(steps).toBeGreaterThan(5);
});

test('with less motion, it changes without turning', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const cube = await open(page);
	await next(cube).click();
	expect(await cube.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	expect(await facing(cube)).toBe('2 upright');
});

test('with three pictures, there are still six sides', async ({ page }) => {
	await open(page);
	const cube = page.getByRole('group', { name: 'Three things' });
	await expect(cube.getByRole('listitem').getByRole('img')).toHaveCount(6);
	await expect(cube.getByRole('img', { name: 'A sheep' })).toHaveCount(2);
});

test('with large text on a small phone, it all fits and the buttons stay put', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const cube = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const where = () => next(cube).evaluate((el) => (el as HTMLElement).offsetTop);
	const before = await where();
	for (let i = 0; i < 6; i++) {
		await next(cube).click();
		const words = cube.getByRole('status');
		expect(await words.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
		expect((await words.boundingBox())!.width).toBeGreaterThan(150);
		expect(await where()).toBe(before);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
});

test('without JavaScript, the pictures are in a row', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/photocube');
	const cube = page.locator('.photo-cube').first();
	const boxes = await Promise.all([0, 1, 2].map((i) => cube.locator('li').nth(i).boundingBox()));
	expect(boxes[1]!.x).toBeGreaterThanOrEqual(boxes[0]!.x + boxes[0]!.width);
	expect(boxes[2]!.y).toBeCloseTo(boxes[0]!.y, 0);
	await expect(next(cube)).toBeHidden();
	await context.close();
});

/** How far round it looks at this moment, in degrees. */
const seen = (cube: Locator) =>
	cube.locator('ul').evaluate((el) => {
		const { m11, m31 } = new DOMMatrix(getComputedStyle(el).transform);
		return (Math.atan2(m31, m11) * 180) / Math.PI;
	});

test('grabbing it while it spins stops it where it is', async ({ page }) => {
	const cube = await open(page);
	await page.addStyleTag({ content: '.photo-cube ul:not(.held) { transition-duration: 20s !important; }' }); // Slow enough to catch.
	await next(cube).click();
	await next(cube).click();
	const box = (await cube.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	const before = await seen(cube);
	await page.mouse.down();
	await page.mouse.move(x - 10, y);
	expect(Math.abs((await seen(cube)) - before)).toBeLessThan(40); // It was on its way to 180.
	await page.mouse.up();
});

test('a very quick flick only goes a little further', async ({ page }) => {
	const cube = await open(page);
	const width = await cube.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	const box = (await cube.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - width * 0.9, y, { steps: 3 });
	await page.mouse.up();
	const [, turn] = await angles(cube);
	expect(turn).toBeLessThanOrEqual(-90);
	expect(turn).toBeGreaterThanOrEqual(-180);
});

test('when the page takes over to scroll, it settles without a flick', async ({ page }) => {
	const cube = await open(page);
	const width = await cube.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	const box = (await cube.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await cube.locator('.window').evaluate((el) => {
		// Stand in for the browser: cancel straight after the drag starts.
		const cancel = () => el.dispatchEvent(new PointerEvent('pointercancel', { isPrimary: true, bubbles: true }));
		el.addEventListener('pointermove', () => setTimeout(cancel), { once: true });
	});
	await page.mouse.move(x - width * 0.3, y);
	await expect(cube.getByRole('status')).toContainText('1 of 6');
	await page.mouse.up();
	await expect(cube.getByRole('status')).toContainText('1 of 6');
});

test('people can still pinch to zoom', async ({ page }) => {
	const cube = await open(page);
	await expect(cube.locator('.window')).toHaveCSS('touch-action', 'pan-y pinch-zoom');
});
