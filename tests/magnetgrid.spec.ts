import { expect, test, type Locator, type Page } from '@playwright/test';

const field = (page: Page) => page.locator('.mg-field .grid').filter({ visible: true });
const dots = (page: Page) => page.locator('.mg-demo section').nth(1).locator('.grid');
/** How many tiles in a grid are leaning. */
const leaning = (grid: Locator) => grid.locator('.tile[style*="--lean"]').count();

async function open(page: Page) {
	await page.goto('/magnetgrid', { waitUntil: 'networkidle' });
	await field(page).scrollIntoViewIfNeeded();
}

/** Puts the pointer somewhere in a grid, counted in tiles, and says where one tile ends up, also in tiles. */
async function point(page: Page, grid: Locator, x: number, y: number, tile: [number, number]) {
	await grid.scrollIntoViewIfNeeded();
	const size = await grid.evaluate((el) => el.getBoundingClientRect().width / Number(el.style.getPropertyValue('--cols')));
	const box = (await grid.boundingBox())!;
	await page.mouse.move(box.x + x * size, box.y + y * size);
	return grid.evaluate(
		async (el, [row, col]) => {
			await new Promise(requestAnimationFrame);
			await Promise.all(el.getAnimations({ subtree: true }).map((slide) => slide.finished.catch(() => {})));
			const cols = Number(el.style.getPropertyValue('--cols'));
			const all = el.getBoundingClientRect();
			const one = el.children[row * cols + col].getBoundingClientRect();
			const size = all.width / cols;
			return { x: (one.left + one.width / 2 - all.left) / size, y: (one.top + one.height / 2 - all.top) / size };
		},
		tile
	);
}

test('a gathering tile never passes the pointer', async ({ page }) => {
	await open(page);
	// This tile's middle is at 4.5 across. Point just to one side, then just to the other.
	for (const x of [4.6, 4.4, 5.5, 3.5]) {
		const now = await point(page, dots(page), x, 3.5, [3, 4]);
		expect(Math.min(4.5, x)).toBeLessThanOrEqual(now.x);
		expect(now.x).toBeLessThanOrEqual(Math.max(4.5, x));
		expect(now.x).not.toBeCloseTo(4.5, 2);
		expect(now.y).toBeCloseTo(3.5, 1);
	}
});

test('moths back away, and one right under the pointer stays calm', async ({ page }) => {
	await open(page);
	expect((await point(page, field(page), 3, 3.5, [3, 3])).x).toBeGreaterThan(3.9);
	expect((await point(page, field(page), 3.5, 3.5, [3, 3])).x).toBeCloseTo(3.5, 1);
	expect((await point(page, field(page), 3.52, 3.5, [3, 3])).x).toBeCloseTo(3.5, 1);
});

test('they notice you over the sign, and its words and button still work', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 860 }); // On a phone, the sign isn't over them.
	await open(page);
	const heading = page.getByRole('heading', { name: 'One of us isn’t a moth' });
	await heading.hover();
	await expect.poll(() => leaning(field(page))).toBeGreaterThan(0);
	const button = page.getByRole('button', { name: 'Ask if anybody’s a butterfly' });
	await button.click();
	await expect(page.getByText('Moth.', { exact: true })).toBeVisible();
	await expect.poll(() => leaning(field(page))).toBeGreaterThan(0);
});

test('the sign is drawn over the moths, at every size', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const heading = page.getByRole('heading', { name: 'One of us isn’t a moth' });
	const withMoths = await heading.screenshot();
	await field(page).evaluate((el) => (el.style.visibility = 'hidden'));
	expect((await heading.screenshot()).equals(withMoths)).toBe(true);
});

test('only the tiles near the pointer do any work', async ({ page }) => {
	await open(page);
	await point(page, field(page), 6, 3.5, [3, 6]);
	expect(await leaning(field(page))).toBeLessThan(30); // Of 84, or 42 on a phone.
});

test('nobody can Tab to a link in a tile, or press it', async ({ page }) => {
	await open(page);
	const reached = await field(page).evaluate((el) => {
		const link = document.createElement('a');
		link.href = '#';
		link.textContent = 'A link that runs away';
		el.children[0].append(link);
		link.focus();
		const box = link.getBoundingClientRect();
		const pressed = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
		return { focused: document.activeElement === link, pressed: pressed === link, tiles: el.hasAttribute('inert') };
	});
	expect(reached).toEqual({ focused: false, pressed: false, tiles: true });
});

test('two grids each answer only to a pointer that is near them', async ({ page }) => {
	await open(page);
	await point(page, field(page), 3.5, 1, [0, 0]);
	expect(await leaning(field(page))).toBeGreaterThan(0);
	expect(await leaning(dots(page))).toBe(0);
});

test('it still knows where you are after its box scrolls, and when it is scaled', async ({ page }) => {
	await open(page);
	await page.evaluate(() => {
		const grid = document.querySelector<HTMLElement>('.mg-field .grid')!;
		const box = document.createElement('div');
		box.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 9999; width: 300px; height: 200px; overflow: auto; background: white';
		const inside = document.createElement('div');
		inside.style.cssText = 'width: 600px; padding: 150px 0 300px; transform: scale(0.8); transform-origin: 0 0';
		inside.append(grid);
		box.append(inside);
		document.body.append(box);
		box.scrollTo(60, 130);
	});
	const grid = page.locator('body > div > div > .grid');
	// Right in the middle of the third row's fourth tile. That's the only place that leaves it still, and pushes both its neighbours.
	const at = await grid.evaluate((el) => {
		const box = el.getBoundingClientRect();
		return { x: box.left + (box.width / 12) * 3.5, y: box.top + (box.height / 7) * 2.5 };
	});
	await page.mouse.move(at.x, at.y);
	const leans = await grid.evaluate((el) => [26, 27, 28].map((i) => parseFloat((el.children[i] as HTMLElement).style.getPropertyValue('--lean'))));
	expect(leans[0]).toBeLessThan(-30);
	expect(Math.abs(leans[1])).toBeLessThan(3);
	expect(leans[2]).toBeGreaterThan(30);
});

test('in a space taller than the crowd, it keeps its shape and still knows where you are', async ({ page }) => {
	await open(page);
	for (const style of ['display: flex; height: 900px', 'display: grid; height: 900px']) {
		await dots(page).evaluate((el, style) => {
			const box = el.parentElement!.matches('.tall') ? el.parentElement! : document.createElement('div');
			box.className = 'tall';
			if (el.parentElement !== box) el.replaceWith(box);
			box.append(el);
			box.style.cssText = style;
		}, style);
		const size = await dots(page).evaluate((el) => ({ wide: el.clientWidth / 24, high: el.clientHeight / 7 }));
		expect(Math.abs(size.high - size.wide)).toBeLessThan(0.5);
		const now = await point(page, dots(page), 4.5, 5.5, [5, 4]);
		expect(now.x).toBeCloseTo(4.5, 1);
		expect(now.y).toBeCloseTo(5.5, 1);
	}
});

test('they notice you even if something on top keeps the pointer to itself', async ({ page }) => {
	await open(page);
	await page.evaluate(() => {
		for (const type of ['pointerdown', 'pointermove', 'pointerout']) document.querySelector('.mg-field')!.addEventListener(type, (event) => event.stopPropagation());
	});
	await point(page, field(page), 1.5, 5, [5, 1]);
	expect(await leaning(field(page))).toBeGreaterThan(0);
	await page.evaluate(() => document.querySelector('.mg-field .grid')!.parentElement!.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: null })));
	expect(await leaning(field(page))).toBe(0);
});

test('there is one crowd, and one butterfly in it, big enough to spot', async ({ page }) => {
	await open(page);
	await expect(field(page)).toHaveCount(1);
	const butterfly = field(page).locator('.mg-butterfly');
	await expect(butterfly).toHaveCount(1);
	expect((await butterfly.boundingBox())!.width).toBeGreaterThan(28);
});

test('nothing sticks out, or makes the page wider', async ({ page }) => {
	await open(page);
	const last = (await field(page).evaluate((el) => Number(el.style.getPropertyValue('--cols')))) - 1;
	await point(page, field(page), last, 3, [3, last]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	expect(await field(page).evaluate((el) => el.getBoundingClientRect().width - el.parentElement!.getBoundingClientRect().width)).toBeLessThanOrEqual(0);
});

test('with less motion, even switched on late, they stand still', async ({ page }) => {
	await open(page);
	expect((await point(page, field(page), 3, 3.5, [3, 3])).x).toBeGreaterThan(3.9);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect((await point(page, field(page), 3.1, 3.5, [3, 3])).x).toBeCloseTo(3.5, 2);
});

test('the moths settle when a mouse leaves the window', async ({ page }) => {
	await open(page);
	await point(page, field(page), 3, 3.5, [3, 3]);
	expect(await leaning(field(page))).toBeGreaterThan(0);
	// What a browser sends then. Playwright's mouse can't really leave.
	await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: null })));
	expect(await leaning(field(page))).toBe(0);
});

test('a finger parts them, and they close up when it lifts or starts to scroll', async ({ browser, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium lets a test hold a finger down.');
	const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });
	const page = await context.newPage();
	await open(page);
	const box = (await field(page).boundingBox())!;
	const finger = await context.newCDPSession(page);
	const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', up = 0) =>
		finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + 100, y: box.y + 100 - up }] });

	await touch('touchStart');
	await expect.poll(() => leaning(field(page))).toBeGreaterThan(0);
	await touch('touchEnd');
	await expect.poll(() => leaning(field(page))).toBe(0);

	const before = await page.evaluate(() => scrollY);
	await touch('touchStart');
	await expect.poll(() => leaning(field(page))).toBeGreaterThan(0);
	for (let up = 10; up <= 90; up += 10) await touch('touchMove', up);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
	expect(await leaning(field(page))).toBe(0);
	await touch('touchEnd');
	expect(await leaning(field(page))).toBe(0);
	await context.close();
});

test('before the JavaScript arrives, it is a crowd of moths sitting still', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/magnetgrid');
	await expect(page.locator('.mg-field svg')).toHaveCount(84 + 42);
	await expect(field(page).locator('svg').first()).toBeVisible();
	await context.close();
});
