import { expect, test, type Page } from '@playwright/test';

const pond = (page: Page) => page.locator('.follow-the-leader').first();
const field = (page: Page) => page.locator('.follow-the-leader').nth(1);

/** Where everybody is standing, compared with the top left of their section. */
const feet = (section: ReturnType<typeof pond>) =>
	section.evaluate((el) => {
		const box = el.getBoundingClientRect();
		return [...el.querySelectorAll('.tfe-follower')].map((one) => {
			const { left, width, bottom } = one.getBoundingClientRect();
			return { x: Math.round(left + width / 2 - box.left), y: Math.round(bottom - box.top) };
		});
	});

async function open(page: Page) {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	await pond(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

/** Moves a mouse to a place in the section, measured from its top left. */
async function moveTo(page: Page, section: ReturnType<typeof pond>, x: number, y: number) {
	const box = (await section.boundingBox())!;
	await page.mouse.move(box.x + x, box.y + y, { steps: 8 });
}

const settle = (page: Page) => page.waitForTimeout(1700);

test('they follow the hand, and line up behind the leader', async ({ page }) => {
	await open(page);
	const { width } = (await pond(page).boundingBox())!;
	await moveTo(page, pond(page), 20, 250);
	await moveTo(page, pond(page), width - 60, 250);
	await settle(page);
	const line = await feet(pond(page));
	expect(Math.abs(line[0].x - (width - 60))).toBeLessThan(3);
	// Level, give or take the pixel that rounding can add: a drawing is snapped to the nearest 64th.
	const heights = line.map(({ y }) => y);
	expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
	expect(line.map(({ x }) => x)).toEqual(line.map(({ x }) => x).sort((a, b) => b - a));
	// Turn round, and they line up on the other side.
	await moveTo(page, pond(page), 60, 250);
	await settle(page);
	const back = await feet(pond(page));
	expect(back.map(({ x }) => x)).toEqual(back.map(({ x }) => x).sort((a, b) => a - b));
});

test('a button still works with a duck standing on it', async ({ page }) => {
	await open(page);
	const button = page.getByRole('button', { name: 'Drop a pea' });
	const box = (await button.boundingBox())!;
	const section = (await pond(page).boundingBox())!;
	// They walk under the hand, so point above the button and then press where the duck is.
	await moveTo(page, pond(page), box.x - section.x + box.width / 2, box.y - section.y - 25);
	await settle(page);
	const duck = (await pond(page).locator('.tfe-follower').first().boundingBox())!;
	const spot = { x: box.x + box.width / 2, y: box.y + 6 };
	expect(duck.y < spot.y && duck.y + duck.height > spot.y && duck.x < spot.x && duck.x + duck.width > spot.x).toBe(true);
	expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.textContent?.trim(), spot)).toBe('Drop a pea');
	await page.mouse.click(spot.x, spot.y);
	await expect(pond(page).getByRole('status')).toHaveText('We did ask nicely.');
	await expect(pond(page).locator('.tfe-follower')).toHaveCount(6);
});

test('you can select the words underneath, and only the words', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	await open(page);
	const words = (await pond(page).getByRole('status').boundingBox())!;
	await page.mouse.move(words.x + 1, words.y + words.height / 2);
	await settle(page);
	await page.mouse.down();
	await page.mouse.move(words.x + words.width - 1, words.y + words.height / 2, { steps: 5 });
	await page.mouse.up();
	expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe('Thank you for understanding.');
	expect(await pond(page).evaluate((el) => (getSelection()!.selectAllChildren(el), getSelection()!.toString()))).not.toContain('🐥');
});

test('the last one waits until you stop', async ({ page }) => {
	await open(page);
	const start = (await feet(pond(page))).at(-1)!;
	const box = (await pond(page).boundingBox())!;
	const last = pond(page).locator('.tfe-follower').last();

	/** Moves the hand, and looks at the slide that starts for the last one. It holds that still, so a busy computer can't be too slow for it. */
	const move = async (x: number) => {
		await page.mouse.move(box.x + x, box.y + 60);
		return last.evaluate((one) => {
			const slide = one.getAnimations().find((each) => (each as CSSTransition).transitionProperty === 'translate')!;
			slide.pause();
			slide.currentTime = 500;
			const isNew = slide.id !== 'seen';
			slide.id = 'seen';
			return { wait: slide.effect!.getTiming().delay, isNew };
		});
	};
	await move(100);
	expect((await feet(pond(page))).at(-1)).toEqual(start); // Half a second in, and he hasn't noticed.
	expect(await move(200)).toEqual({ wait: 600, isNew: true }); // The wait began again.
	expect((await feet(pond(page))).at(-1)).toEqual(start);

	await last.evaluate((one) => one.getAnimations().forEach((slide) => slide.play()));
	await expect.poll(async () => (await feet(pond(page))).at(-1)!.y).toBeLessThan(start.y - 20);
});

test('they stay where they were when you leave, and when the page scrolls', async ({ page }) => {
	await open(page);
	await moveTo(page, pond(page), 150, 150);
	await settle(page);
	const before = await feet(pond(page));
	await page.evaluate(() => scrollBy({ top: 60, behavior: 'instant' }));
	await settle(page);
	expect(await feet(pond(page))).toEqual(before);
	const waiting = await feet(pond(page));
	await moveTo(page, field(page), 100, 100);
	await settle(page);
	expect((await feet(field(page)))[0].x).toBeGreaterThan(95);
	expect((await feet(field(page)))[0].x).toBeLessThan(105);
	// The way to the field crosses the pond, so they may have moved, but they're still in it.
	expect(waiting).toHaveLength(5);
	const { height } = (await pond(page).boundingBox())!;
	for (const { y } of await feet(pond(page))) expect(y).toBeLessThanOrEqual(height);
});

test('nothing runs once they have caught up', async ({ page }) => {
	await open(page);
	await moveTo(page, pond(page), 150, 150);
	await settle(page);
	expect(await pond(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('nobody leaves the section, wherever you point', async ({ page }) => {
	await open(page);
	const { width, height } = (await pond(page).boundingBox())!;
	for (const [x, y] of [[2, 2], [width - 2, 2], [width - 2, height - 2], [2, height - 2]]) {
		await moveTo(page, pond(page), x, y);
		await settle(page);
		const out = await pond(page).evaluate((el) => {
			const box = el.getBoundingClientRect();
			return [...el.querySelectorAll('.tfe-follower')].map((one) => one.getBoundingClientRect()).filter((one) => one.left < box.left - 1 || one.right > box.right + 1 || one.top < box.top - 1 || one.bottom > box.bottom + 1).length;
		});
		expect(out).toBe(0);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a tap calls them over, on a touch screen', async ({ page, hasTouch }) => {
	test.skip(!hasTouch, 'This needs a touch screen.');
	await open(page);
	const box = (await pond(page).boundingBox())!;
	await page.touchscreen.tap(box.x + 90, box.y + 230);
	await settle(page);
	expect(Math.abs((await feet(pond(page)))[0].x - 90)).toBeLessThan(3);
});

test('with less motion, they wait at the bottom', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	const before = await feet(pond(page));
	await pond(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await moveTo(page, pond(page), 30, 60);
	await page.waitForTimeout(300);
	expect((await feet(pond(page))).map(({ y }) => y)).toEqual(before.map(({ y }) => y));
});

test('without JavaScript, they wait in the same places, on right-to-left pages too', async ({ page, browser, baseURL, viewport }) => {
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	const awake = await feet(pond(page));
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	expect(await feet(pond(page))).toEqual(awake);
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport });
	const asleep = await context.newPage();
	await asleep.goto('/followtheleader');
	const line = await feet(pond(asleep));
	expect(line).toEqual(awake);
	expect(new Set(line.map(({ x }) => x)).size).toBe(5);
	await context.close();
});

test('the words fit on a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	const cutOff = await page.locator('.ftl section > *').evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().right > el.parentElement!.getBoundingClientRect().right).length);
	expect(cutOff).toBe(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the family is drawn, one drawing each, and nothing is an emoji', async ({ page }) => {
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	await expect(pond(page).locator('.tfe-follower > svg')).toHaveCount(5);
	await expect(field(page).locator('.tfe-follower > svg')).toHaveCount(6);
	expect(await page.locator('.ftl').textContent()).not.toMatch(/\p{Extended_Pictographic}/u);
	// A drawing is exactly as big as the emoji was, so the line keeps its spacing.
	const [leader, duckling] = await pond(page).locator('.tfe-follower > svg').evaluateAll((all) => all.map((one) => one.getBoundingClientRect()));
	expect(leader.width / duckling.width).toBeCloseTo(1.6, 1);
});

test('a picture twice as wide as it is tall is not squashed', async ({ page }) => {
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	const picture = await pond(page).locator('.tfe-follower').first().evaluate(async (one) => {
		const img = Object.assign(document.createElement('img'), { alt: '' });
		img.src = Object.assign(document.createElement('canvas'), { width: 200, height: 100 }).toDataURL();
		one.querySelector('svg')!.replaceWith(img);
		await img.decode();
		return { fit: getComputedStyle(img).objectFit, shape: Math.round((img.naturalWidth / img.naturalHeight) * 10) / 10 };
	});
	// "contain" draws it whole, in its own shape, inside the square each follower gets.
	expect(picture).toEqual({ fit: 'contain', shape: 2 });
});

test("a page's own parade and follower rules leave the family alone", async ({ page }) => {
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	await page.addStyleTag({ content: '.parade, .follower, .late { display: none !important }' });
	await expect(pond(page).locator('.follower, .tfe-follower').first()).toBeVisible();
});

test('the leader is bigger, but its lines are no heavier', async ({ page }) => {
	await page.goto('/followtheleader', { waitUntil: 'networkidle' });
	const lines = await pond(page).locator('.ftl-drawing path').evaluateAll((all) => all.map((path) => getComputedStyle(path).vectorEffect));
	expect(new Set(lines)).toEqual(new Set(['non-scaling-stroke']));
});
