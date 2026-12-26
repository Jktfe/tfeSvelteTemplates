import { expect, test, type Page } from '@playwright/test';

const dome = (page: Page) => page.locator('.tfe-dome');
const dialog = (page: Page) => page.getByRole('dialog');

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/domegallery', { waitUntil: 'networkidle' });
	await dome(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return (await dome(page).boundingBox())!;
}

/** Which way the globe faces on the screen right now, in degrees. */
const facing = (page: Page) =>
	dome(page).locator('ul').evaluate((el) => {
		const { m11, m22, m23, m31 } = new DOMMatrix(getComputedStyle(el).transform);
		return { across: (Math.atan2(m31, m11) * 180) / Math.PI, up: (-Math.atan2(m23, m22) * 180) / Math.PI };
	});

type Box = { x: number; y: number; width: number; height: number };

/** Drags from the middle of the globe. */
async function drag(page: Page, box: Box, right: number, down: number, pause = 0) {
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + right, y + down, { steps: 6 });
	await page.waitForTimeout(pause);
	await page.mouse.up();
}

/** Presses the picture nearest to the middle, as the exact middle can be a gap between two. */
async function pressMiddle(page: Page) {
	const { x, y } = await dome(page).evaluate((el) => {
		const middleOf = (e: Element) => {
			const { left, top, width, height } = e.getBoundingClientRect();
			return { x: left + width / 2, y: top + height / 2 };
		};
		const middle = middleOf(el);
		const inFront = [...el.querySelectorAll('li button')].filter((button) => {
			const { x, y } = middleOf(button);
			return button.contains(document.elementFromPoint(x, y));
		});
		const far = (e: Element) => Math.hypot(middleOf(e).x - middle.x, middleOf(e).y - middle.y);
		return middleOf(inFront.sort((a, b) => far(a) - far(b))[0]);
	});
	await page.mouse.click(x, y);
}

for (const [way, right, down] of [['right', 80, 0], ['left', -80, 0], ['down', 0, 80], ['up', 0, -80], ['down and right', 60, 60]] as const) {
	test(`it follows a drag ${way}, and stays put if you stop before letting go`, async ({ page }) => {
		const box = await open(page);
		const before = await facing(page);
		await drag(page, box, right, down, 200);
		const after = await facing(page);
		expect(Math.sign(Math.round((after.across - before.across) / 3))).toBe(Math.sign(right));
		expect(Math.sign(Math.round((after.up - before.up) / 3))).toBe(Math.sign(down));
		await page.waitForTimeout(400);
		expect((await facing(page)).across).toBeCloseTo(after.across, 1);
		expect((await facing(page)).up).toBeCloseTo(after.up, 1);
		await expect(dialog(page)).toHaveCount(0); // A drag isn't a press.
	});
}

test('the picture you drag stays under the pointer', async ({ page }) => {
	const box = await open(page);
	const middle = (el: Element) => {
		const { x, y, width, height } = el.getBoundingClientRect();
		return { x: x + width / 2, y: y + height / 2 };
	};
	const first = dome(page).locator('li').first();
	const before = await first.evaluate(middle);
	await drag(page, box, 30, 30, 200);
	const after = await first.evaluate(middle);
	expect(Math.abs(after.x - before.x - 30)).toBeLessThan(8);
	expect(Math.abs(after.y - before.y - 30)).toBeLessThan(8);
});

test('a quick flick keeps it going both ways, then it slows down and stops', async ({ page }) => {
	const box = await open(page);
	let later = { across: 0, up: 0 };
	// A busy computer can be too slow to make a quick flick, so it gets a few tries.
	await expect(async () => {
		await drag(page, box, 50, 15);
		const letGo = await facing(page);
		await page.waitForTimeout(2200);
		later = await facing(page);
		expect(Math.abs(later.across - letGo.across)).toBeGreaterThan(3);
		expect(later.up - letGo.up).toBeGreaterThan(1);
	}).toPass({ timeout: 20_000 });
	await page.waitForTimeout(200);
	expect((await facing(page)).across).toBeCloseTo(later.across, 1);
});

test('it stops at the top and the bottom, and pictures cover it all the way there', async ({ page }) => {
	const box = await open(page, 'reduce');
	for (const [down, end] of [[1, 90], [-1, -90]]) {
		for (let i = 0; i < 6; i++) await drag(page, box, 0, down * box.height * 0.45, 120);
		expect((await facing(page)).up).toBeCloseTo(end, 1);
		// Looks for gaps bigger than the thin lines between pictures.
		const covered = await dome(page).evaluate((el) => {
			const { x, y, width } = el.querySelector('.tfe-dome-window')!.getBoundingClientRect();
			const size = el.querySelector('.tfe-dome-window')!.clientHeight;
			let hits = 0;
			let all = 0;
			for (let across = -0.4; across <= 0.4; across += 0.02) {
				for (let down = -0.4; down <= 0.4; down += 0.02) {
					if (Math.hypot(across, down) > 0.4) continue;
					all++;
					if (document.elementFromPoint(x + width / 2 + across * size, y + size / 2 + down * size)?.closest('li button')) hits++;
				}
			}
			return hits / all;
		});
		expect(covered).toBeGreaterThan(0.75);
	}
});

test('a finger on a spinning globe stops it, and does not open a picture', async ({ page }) => {
	const box = await open(page);
	await drag(page, box, 60, 20);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.waitForTimeout(100);
	await page.mouse.down();
	const caught = await facing(page);
	await page.waitForTimeout(500);
	expect((await facing(page)).across).toBeCloseTo(caught.across, 1);
	expect((await facing(page)).up).toBeCloseTo(caught.up, 1);
	await page.mouse.up();
	await page.waitForTimeout(200);
	expect((await facing(page)).across).toBeCloseTo(caught.across, 1);
	await expect(dialog(page)).toHaveCount(0);

	// Now that it's still, a press opens one.
	await pressMiddle(page);
	await expect(dialog(page)).toBeVisible();
});

test('catching it after a few turns does not unwind them', async ({ page }) => {
	const box = await open(page);
	const across = () => dome(page).locator('ul').evaluate((el) => parseFloat(el.style.getPropertyValue('--across')));
	for (let i = 0; i < 9; i++) await drag(page, box, box.width * 0.4, 0, 120);
	const before = await across();
	expect(Math.abs(before)).toBeGreaterThan(200);
	await page.mouse.down();
	await page.mouse.up();
	expect(await across()).toBeCloseTo(before, 0);
});

test('press a picture to see it large, and press again to put it back', async ({ page }) => {
	const box = await open(page);
	await pressMiddle(page);
	await expect(dialog(page)).toBeVisible();
	await expect(dialog(page).locator('p')).not.toBeEmpty();
	await page.mouse.click(5, 5);
	await expect(dialog(page)).toHaveCount(0);

	// It still opens after a drag.
	await drag(page, box, 40, 40, 200);
	await pressMiddle(page);
	await expect(dialog(page)).toBeVisible();
	await dialog(page).getByRole('button', { name: 'Close' }).click();
	await expect(dialog(page)).toHaveCount(0);
});

test('Tab turns the globe to each picture, once each, and Escape brings you back', async ({ page, browserName }) => {
	const box = await open(page, 'reduce');
	const first = dome(page).getByRole('button', { name: 'The mountain', exact: true });
	await first.focus();
	const seen: string[] = [];
	for (let i = 0; i < 24; i++) {
		const now = await page.evaluate(() => {
			const { left, top, width, height } = document.activeElement!.getBoundingClientRect();
			return { name: document.activeElement!.querySelector('img')?.alt ?? '', x: left + width / 2, y: top + height / 2 };
		});
		seen.push(now.name);
		if (i) expect(Math.abs(now.x - (box.x + box.width / 2))).toBeLessThan(5);
		if (i) expect(Math.abs(now.y - (box.y + box.height / 2))).toBeLessThan(5);
		if (i < 23) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	}
	expect(new Set(seen).size).toBe(24);

	await page.keyboard.press('Enter');
	await expect(dialog(page).locator('p')).toHaveText('Home. The milk had gone off');
	await page.keyboard.press('Escape');
	await expect(dialog(page)).toHaveCount(0);
	expect(await page.evaluate(() => document.activeElement!.querySelector('img')?.alt)).toBe('Home. The milk had gone off');
});

test('with less motion, it stops where you let go, even after a flick', async ({ page }) => {
	const box = await open(page, 'reduce');
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 60, y + 20, { steps: 6 });
	// Remembers where it was just before letting go, as reading it from here would take too long to count as a flick.
	await dome(page).evaluate((el) => {
		const globe = el.querySelector('ul')!;
		addEventListener('pointerup', () => (globe.dataset.before = getComputedStyle(globe).transform), { capture: true, once: true });
	});
	await page.mouse.move(x + 90, y + 30, { steps: 3 });
	await page.mouse.up();
	await page.waitForTimeout(300);
	const [before, after] = await dome(page).locator('ul').evaluate((el) => [el.dataset.before, getComputedStyle(el).transform]);
	expect(before).toContain('matrix3d');
	expect(after).toBe(before);
});

test('a swipe up on the globe still scrolls the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	const box = await open(page);
	const before = await page.evaluate(() => scrollY);
	const session = await page.context().newCDPSession(page);
	await session.send('Input.synthesizeScrollGesture', { x: box.x + box.width / 2, y: box.y + box.height * 0.6, yDistance: -200, gestureSourceType: 'touch' });
	expect((await page.evaluate(() => scrollY)) - before).toBeGreaterThan(100);
	await expect(dialog(page)).toHaveCount(0);
});

test('a swipe that starts sideways can then go up or down, and the page stays still', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	const box = await open(page);
	const scrolled = await page.evaluate(() => scrollY);
	const before = await facing(page);
	const session = await page.context().newCDPSession(page);
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', right = 0, down = 0) =>
		session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + right, y: y + down }] });
	await touch('touchStart');
	for (let i = 1; i <= 5; i++) await touch('touchMove', i * 10, 0);
	for (let i = 1; i <= 8; i++) await touch('touchMove', 50, i * 10);
	await page.waitForTimeout(150);
	const after = await facing(page);
	await touch('touchEnd');
	expect(after.across - before.across).toBeGreaterThan(5);
	expect(after.up - before.up).toBeGreaterThan(8);
	expect(await page.evaluate(() => scrollY)).toBe(scrolled);
});

test('without JavaScript, every picture is there once', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/domegallery');
	await expect(dome(page).locator('li:visible')).toHaveCount(24);
	await context.close();
});

test('it fits a small phone with large text, large picture included', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 480 });
	await open(page, 'reduce');
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	await dome(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await pressMiddle(page);
	const large = (await dialog(page).boundingBox())!;
	expect(large.x).toBeGreaterThanOrEqual(0);
	expect(large.x + large.width).toBeLessThanOrEqual(320);
	expect(large.y + large.height).toBeLessThanOrEqual(480);
});
