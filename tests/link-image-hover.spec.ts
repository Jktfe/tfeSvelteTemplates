import { expect, test, type Page } from '@playwright/test';

let asked: string[];

async function open(page: Page) {
	asked = [];
	page.on('request', (request) => asked.push(request.url()));
	await page.goto('/linkimagehover', { waitUntil: 'networkidle' });
	const link = page.locator('.lh-story').getByRole('link', { name: 'quiet green forest' });
	return { link, picture: link.locator('img') };
}

const boxOf = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;

/** Pins the link to a corner of the screen, inside a parent that hides anything outside it. */
async function pin(link: ReturnType<Page['locator']>, corner: string) {
	await link.evaluate((el, corner) => {
		const parent = document.createElement('div');
		parent.style.cssText = `position: fixed; z-index: 99999; overflow: hidden; ${corner}`;
		document.body.append(parent);
		parent.append(el);
		parent.id = 'pinned';
	}, corner);
	const pinned = link.page().locator('#pinned a');
	return { pinned, picture: pinned.locator('img') };
}

test('downloads and shows the picture only when asked, and Escape puts it away', async ({ page }) => {
	const { link, picture } = await open(page);
	await expect(link).toHaveCSS('text-decoration-line', 'underline');
	await expect(picture).toBeHidden();
	expect(asked.filter((url) => url.includes('forest-path'))).toHaveLength(0);

	await link.hover();
	await expect(picture).toBeVisible();
	expect(asked.filter((url) => url.includes('forest-path'))).toHaveLength(1);
	await page.keyboard.press('Escape');
	await expect(picture).toBeHidden();
});

test('the pointer can cross to the picture, and clicking it follows the link', async ({ page }) => {
	await page.route('https://en.wikipedia.org/**', (route) => route.fulfill({ body: 'Forest' }));
	const { link, picture } = await open(page);
	await link.hover();
	await expect(picture).toBeVisible();
	await page.waitForTimeout(500);
	const [from, to] = [await boxOf(link), await boxOf(picture)];
	const middle = to.x + to.width / 2;
	await page.mouse.move(middle, from.y + from.height / 2);
	await page.mouse.move(middle, to.y + to.height / 2, { steps: 25 });
	await expect(picture).toBeVisible();
	await page.mouse.down();
	await page.mouse.up();
	await expect(page).toHaveURL(/wiki\/Forest/);
});

test('shows for the keyboard too', async ({ page }) => {
	const { link, picture } = await open(page);
	await page.keyboard.press('Shift'); // Tells the browser a keyboard is in use.
	await link.focus();
	await expect(picture).toBeVisible();
	await link.blur();
	await expect(picture).toBeHidden();
});

for (const corner of ['top: 0; left: 0', 'top: 0; right: 0', 'bottom: 0; left: 0', 'bottom: 0; right: 0']) {
	test(`stays whole and on screen at ${corner}`, async ({ page }) => {
		const { link } = await open(page);
		const { pinned, picture } = await pin(link, corner);
		await pinned.hover();
		await expect(picture).toBeVisible();
		await page.waitForTimeout(600);
		const [box, words, screen] = [await boxOf(picture), await boxOf(pinned), page.viewportSize()!];
		// A tilted picture's corners reach a few pixels past its own edges.
		expect(box.x).toBeGreaterThanOrEqual(-1);
		expect(box.y).toBeGreaterThanOrEqual(-1);
		expect(box.x + box.width).toBeLessThanOrEqual(screen.width + 1);
		expect(box.y + box.height).toBeLessThanOrEqual(screen.height + 1);
		// Beside the link, never on top of it.
		const above = box.y + box.height <= words.y + 1;
		const below = box.y >= words.y + words.height - 1;
		expect(above || below).toBe(true);
	});
}

test('one tap follows the link', async ({ browser }) => {
	const context = await browser.newContext({ hasTouch: true });
	const page = await context.newPage();
	await page.route('https://en.wikipedia.org/**', (route) => route.fulfill({ body: 'Forest' }));
	const { link } = await open(page);
	await link.tap();
	await expect(page).toHaveURL(/wiki\/Forest/);
	await context.close();
});

test('a broken picture leaves an ordinary link', async ({ page }) => {
	await page.route('**/forest-path.webp', (route) => route.abort());
	const { link, picture } = await open(page);
	await link.hover();
	await page.waitForTimeout(500);
	await expect(picture).toBeHidden();
	await expect(link).toBeVisible();
});

test('the demo fits a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await open(page);
	const wide = await page.locator('.lh-demo').evaluate((demo) => {
		const edge = demo.getBoundingClientRect().right + 1;
		return [...demo.querySelectorAll('section, .lh-stage, a')].filter((el) => el.getBoundingClientRect().right > edge).length;
	});
	expect(wide).toBe(0);
});

for (const size of ['176px', '900px']) {
	test(`a ${size} picture fits a phone on its side, with a two-line link in large text`, async ({ page }) => {
		await page.setViewportSize({ width: 568, height: 320 });
		const { link } = await open(page);
		const { pinned, picture } = await pin(link, 'top: 110px; left: 20px; width: 220px; font-size: 32px; overflow: visible');
		await pinned.locator('.preview').evaluate((el, size) => el.style.setProperty('--size', size), size);
		await pinned.hover({ position: { x: 5, y: 5 } });
		await expect(picture).toBeVisible();
		await page.waitForTimeout(600);
		const box = await boxOf(picture);
		expect(box.y).toBeGreaterThanOrEqual(-3);
		expect(box.y + box.height).toBeLessThanOrEqual(323);
	});
}

test('Tab shows the picture even when the page has to scroll to the link', async ({ page }) => {
	const { link, picture } = await open(page);
	await page.setViewportSize({ width: 800, height: 400 });
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.keyboard.press('Shift');
	await link.focus();
	await page.waitForTimeout(700);
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	await expect(picture).toBeVisible();
	await page.waitForTimeout(400);
	const [box, words] = [await boxOf(picture), await boxOf(link)];
	expect(box.y).toBeGreaterThanOrEqual(-3);
	expect(box.y + box.height).toBeLessThanOrEqual(403);
	expect(box.y + box.height <= words.y + 1 || box.y >= words.y + words.height - 1).toBe(true);
});

test('scrolling moves the picture with its link, and away when the link has gone', async ({ page }) => {
	const { link, picture } = await open(page);
	await page.setViewportSize({ width: 800, height: 568 });
	await page.keyboard.press('Shift');
	await link.focus();
	const scrollLinkTo = (y: number) =>
		link.evaluate((el, y) => window.scrollBy({ top: el.getBoundingClientRect().top - y, behavior: 'instant' }), y);
	for (const y of [70, 500]) {
		await scrollLinkTo(y);
		await page.waitForTimeout(800);
		await expect(picture).toBeVisible();
		const box = await boxOf(picture);
		expect(box.y).toBeGreaterThanOrEqual(-3);
		expect(box.y + box.height).toBeLessThanOrEqual(571);
	}
	await scrollLinkTo(-100);
	await page.waitForTimeout(800);
	await expect(picture).toBeHidden();
	await scrollLinkTo(300);
	await expect(picture).toBeVisible();
});

test('still opens after its link was scrolled away and left', async ({ page }) => {
	const { link, picture } = await open(page);
	await page.keyboard.press('Shift');
	await link.focus();
	const home = await page.evaluate(() => window.scrollY);
	await link.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom + 100, behavior: 'instant' }));
	await page.waitForTimeout(400);
	await link.blur();
	await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), home);
	await page.waitForTimeout(400);
	await link.hover();
	await expect(picture).toBeVisible();
});

test('goes away when its link is scrolled out of a box on the page', async ({ page }) => {
	const { link } = await open(page);
	const { pinned, picture } = await pin(link, 'top: 250px; left: 20px; height: 60px; overflow: auto');
	await pinned.evaluate((el) => el.insertAdjacentHTML('afterend', '<div style="height: 400px"></div>'));
	await page.keyboard.press('Shift');
	await pinned.focus();
	await expect(picture).toBeVisible();
	await page.locator('#pinned').evaluate((box) => box.scrollTo({ top: 200, behavior: 'instant' }));
	await page.waitForTimeout(600);
	await expect(picture).toBeHidden();
});

test('keeps its size while it closes', async ({ page }) => {
	const { link, picture } = await open(page);
	await link.hover();
	await expect(picture).toBeVisible();
	await page.waitForTimeout(700);
	const widths = await link.evaluate(async (el) => {
		const img = el.querySelector('img')!;
		const seen = [img.offsetWidth];
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		for (let i = 0; i < 12; i++) {
			await new Promise(requestAnimationFrame);
			seen.push(img.offsetWidth);
		}
		return seen;
	});
	// Either its own size, or gone.
	expect(widths.filter((width) => width !== 0 && width !== widths[0])).toEqual([]);
});
