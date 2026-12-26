import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/photoring', { waitUntil: 'networkidle' });
	const ring = page.locator('.photo-ring').first();
	await ring.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return ring;
}

const next = (ring: Locator) => ring.getByRole('button', { name: 'Next picture' });
const previous = (ring: Locator) => ring.getByRole('button', { name: 'Previous picture' });
const angle = (ring: Locator) => ring.locator('ul').evaluate((el) => parseFloat(el.style.getPropertyValue('--angle')));

/** Which picture really faces you, from where CSS has put them: the one turned the least. */
const facing = (ring: Locator) =>
	ring.locator('ul').evaluate((ul) => {
		const spin = new DOMMatrix(getComputedStyle(ul).transform);
		const towards = [...ul.children].map((li) => spin.multiply(new DOMMatrix(getComputedStyle(li).transform)).m33);
		return ul.children[towards.indexOf(Math.max(...towards))].querySelector('img')!.alt;
	});

/** Drags sideways, a little at a time. */
async function drag(page: Page, ring: Locator, distance: number, pause = 200) {
	const box = (await ring.locator('.window').boundingBox())!;
	const y = box.y + box.height / 2;
	await page.mouse.move(box.x + box.width / 2, y);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2 + distance, y, { steps: 8 });
	await page.waitForTimeout(pause); // Stop first, so it isn't a flick.
	await page.mouse.up();
}

test('the buttons spin it, and the words match the picture at the front', async ({ page }) => {
	const ring = await open(page);
	await expect(ring.getByRole('status')).toContainText('Mountains, mostly uphill 1 of 6');
	await next(ring).click();
	await expect(ring.getByRole('status')).toContainText('The sea, still wet 2 of 6');
	await expect.poll(() => facing(ring)).toBe('The sea, still wet');
});

test('it goes round for ever, and never unwinds', async ({ page }) => {
	const ring = await open(page);
	await previous(ring).click();
	await expect(ring.getByRole('status')).toContainText('6 of 6');
	expect(await angle(ring)).toBe(60); // One step back, not five steps on.
	for (let i = 0; i < 8; i++) await next(ring).click();
	await expect(ring.getByRole('status')).toContainText('2 of 6');
	expect(await angle(ring)).toBe(-420);
	await expect.poll(() => facing(ring)).toBe('The sea, still wet');
});

test('dragging spins it, and it settles on a picture', async ({ page }) => {
	const ring = await open(page);
	const width = await ring.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	await drag(page, ring, -width * 0.8);
	await expect(ring.getByRole('status')).toContainText('2 of 6');
	expect(await angle(ring)).toBe(-60);
	await drag(page, ring, width * 0.3); // Not far enough, so it goes back.
	await expect(ring.getByRole('status')).toContainText('2 of 6');
	expect(await angle(ring)).toBe(-60);
});

test('pressing a picture at the side brings it to the front', async ({ page }) => {
	const ring = await open(page);
	await page.waitForTimeout(100);
	// Find a spot where the picture on the left really is on top.
	const spot = await ring.evaluate((el) => {
		const box = el.querySelector('.window')!.getBoundingClientRect();
		for (let x = box.left + 4; x < box.right; x += 4) {
			const under = document.elementFromPoint(x, box.top + box.height / 2);
			if (under instanceof HTMLImageElement && under.alt === 'The sky, showing off') return { x, y: box.top + box.height / 2 };
		}
	});
	expect(spot).toBeTruthy();
	await page.mouse.click(spot!.x, spot!.y);
	await expect(ring.getByRole('status')).toContainText('The sky, showing off 6 of 6');
	expect(await angle(ring)).toBe(60); // The shorter way round.
});

test('it spins smoothly', async ({ page }) => {
	const ring = await open(page);
	const steps = await ring.evaluate(async (el) => {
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

test('with less motion, it changes without spinning', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const ring = await open(page);
	await next(ring).click();
	expect(await ring.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	expect(await facing(ring)).toBe('The sea, still wet');
});

test('screen readers get a list of every picture', async ({ page }) => {
	const ring = await open(page);
	await expect(page.getByRole('group', { name: 'Six places' })).toHaveCount(1);
	await expect(ring.getByRole('listitem').getByRole('img')).toHaveCount(6);
});

test('on a small phone, nothing sticks out, even while it spins', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const ring = await open(page);
	await next(ring).click();
	for (let i = 0; i < 5; i++) {
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		await page.waitForTimeout(80);
	}
});

test('without JavaScript, the pictures are in a row', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/photoring');
	const ring = page.locator('.photo-ring').first();
	const boxes = await Promise.all([0, 1, 2].map((i) => ring.locator('li').nth(i).boundingBox()));
	expect(boxes[1]!.x).toBeGreaterThanOrEqual(boxes[0]!.x + boxes[0]!.width);
	expect(boxes[2]!.y).toBeCloseTo(boxes[0]!.y, 0);
	await expect(next(ring)).toBeHidden();
	await context.close();
});

test('letting go outside ends the drag', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	const ring = await open(page);
	const box = (await ring.locator('.window').boundingBox())!;
	const x = box.x + box.width / 2;
	await page.mouse.move(x, box.y + 3);
	await page.mouse.down();
	await page.mouse.move(x, box.y - 30); // Straight up, so it never becomes a drag.
	await page.mouse.up();
	await page.mouse.move(x, box.y + 40);
	await page.mouse.move(x + 150, box.y + 40, { steps: 5 });
	expect(await angle(ring)).toBeCloseTo(0);
});

test('with large text on a small phone, the words fit and the buttons stay put', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const ring = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const where = () => next(ring).evaluate((el) => (el as HTMLElement).offsetTop);
	const before = await where();
	for (let i = 0; i < 6; i++) {
		await next(ring).click();
		const words = ring.getByRole('status');
		expect(await words.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
		expect((await words.boundingBox())!.width).toBeGreaterThan(150);
		expect(await where()).toBe(before);
	}
});

/** How far round it looks at this moment, in degrees. */
const seen = (ring: Locator) =>
	ring.locator('ul').evaluate((el) => {
		const { m11, m31 } = new DOMMatrix(getComputedStyle(el).transform);
		return (Math.atan2(m31, m11) * 180) / Math.PI;
	});

test('grabbing it while it spins stops it where it is', async ({ page }) => {
	const ring = await open(page);
	await page.addStyleTag({ content: '.photo-ring ul:not(.held) { transition-duration: 20s !important; }' }); // Slow enough to catch.
	await next(ring).click();
	await next(ring).click();
	const box = (await ring.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	const before = await seen(ring);
	await page.mouse.down();
	await page.mouse.move(x - 10, y);
	expect(Math.abs((await seen(ring)) - before)).toBeLessThan(40); // It was on its way to 120.
	await page.mouse.up();
});

test('a very quick flick only goes a little further', async ({ page }) => {
	const ring = await open(page);
	const width = await ring.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	const box = (await ring.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - width * 0.9, y, { steps: 3 });
	await page.mouse.up();
	const turned = -(await angle(ring)) / 60;
	expect(turned).toBeGreaterThanOrEqual(1);
	expect(turned).toBeLessThanOrEqual(3);
});

test('when the page takes over to scroll, it settles without a flick', async ({ page }) => {
	const ring = await open(page);
	const width = await ring.locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	const box = (await ring.locator('.window').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await ring.locator('.window').evaluate((el) => {
		// Stand in for the browser: cancel straight after the drag starts.
		const cancel = () => el.dispatchEvent(new PointerEvent('pointercancel', { isPrimary: true, bubbles: true }));
		el.addEventListener('pointermove', () => setTimeout(cancel), { once: true });
	});
	await page.mouse.move(x - width * 0.3, y);
	await expect(ring.getByRole('status')).toContainText('1 of 6');
	await page.mouse.up();
	await expect(ring.getByRole('status')).toContainText('1 of 6');
});

test('people can still pinch to zoom', async ({ page }) => {
	const ring = await open(page);
	await expect(ring.locator('.window')).toHaveCSS('touch-action', 'pan-y pinch-zoom');
});
