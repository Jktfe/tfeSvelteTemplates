import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/swishbutton', { waitUntil: 'networkidle' });
	return page.locator('.swish');
}

/** How big the circle is now: a small dot, or 150% when it's full. */
const circle = (button: Locator) => button.locator('.fill').evaluate((el) => getComputedStyle(el).clipPath.match(/circle\(([^ ]+)/)![1]);

test("the dot doesn't touch the words", async ({ page }) => {
	const buttons = await open(page);
	for (const button of await buttons.all()) {
		const gap = await button.evaluate((el) => {
			const words = document.createRange();
			words.selectNodeContents([...el.childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim())!);
			const [, radius, x] = getComputedStyle(el.querySelector('.fill')!).clipPath.match(/circle\(([\d.]+)px at ([\d.]+)px/)!;
			return words.getBoundingClientRect().left - el.querySelector('.fill')!.getBoundingClientRect().left - Number(x) - Number(radius);
		});
		expect(gap).toBeGreaterThan(4);
	}
});

test('pointing at it fills it, and moving away empties it', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	const button = (await open(page)).first();
	await button.hover();
	await expect.poll(() => circle(button)).toBe('150%');
	await page.mouse.move(0, 0);
	await expect.poll(() => circle(button)).toMatch(/px$/);
});

test('after a tap, it goes back to a dot', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'needs a touch screen');
	const button = (await open(page)).first();
	await button.tap();
	await expect(button).toContainText('I did say');
	await expect.poll(() => circle(button)).toMatch(/px$/);
});

test('reaching it with the keyboard fills it, and Enter presses it', async ({ page }) => {
	const button = (await open(page)).first();
	await page.keyboard.press('Tab'); // So the browser knows someone's using the keyboard.
	await button.focus();
	await expect.poll(() => circle(button)).toBe('150%');
	await page.keyboard.press('Enter');
	await expect(button).toContainText('I did say');
});

test("a button that's switched off stays a dot", async ({ page }) => {
	await open(page);
	const button = page.getByRole('button', { name: 'Biscuits (sold out)' });
	await button.hover({ force: true });
	await page.waitForTimeout(600);
	expect(await circle(button)).toMatch(/px$/);
});

test('with less motion, it changes at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const button = (await open(page)).first();
	await page.keyboard.press('Tab');
	await button.focus();
	expect(await circle(button)).toBe('150%');
});

for (const theme of ['light', 'dark'] as const) {
	test(`the words can be read on every colour, in ${theme}`, async ({ page }) => {
		const buttons = await open(page);
		await page.evaluate((choice) => (document.documentElement.dataset.theme = choice), theme);
		for (const button of await buttons.all()) {
			const contrast = await button.locator('.fill').evaluate((el) => {
				const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
				const light = (color: string) => {
					pen.fillStyle = color;
					pen.fillRect(0, 0, 1, 1);
					const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
					return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
				};
				const [words, behind] = [light(getComputedStyle(el).color), light(getComputedStyle(el).backgroundColor)];
				return Math.max(words, behind) / Math.min(words, behind);
			});
			expect(contrast).toBeGreaterThan(4.5);
		}
	});
}

/** Where the plain words are, and where the ones on the colour are. */
const bothWords = (button: Locator) =>
	button.evaluate((el) => {
		const where = (box: Element) => {
			const words = document.createRange();
			words.selectNodeContents([...box.childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim())!);
			const { left, top, right, bottom } = words.getBoundingClientRect();
			return [left, top, right, bottom].map(Math.round);
		};
		return [where(el), where(el.querySelector('.fill')!)];
	});

test('the two sets of words line up exactly, at rest and partway', async ({ page }) => {
	const buttons = await open(page);
	for (const button of await buttons.all()) {
		const [plain, coloured] = await bothWords(button);
		expect(coloured).toEqual(plain);
	}
	const button = buttons.first();
	await page.keyboard.press('Tab');
	await button.focus();
	await button.evaluate((el) => el.getAnimations({ subtree: true }).forEach((move) => (move.pause(), (move.currentTime = 200))));
	const [plain, coloured] = await bothWords(button);
	expect(coloured).toEqual(plain);
});

test('with large text on a small phone, the words fit and still line up', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const buttons = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	for (const button of await buttons.all()) {
		const [plain, coloured] = await bothWords(button);
		expect(coloured).toEqual(plain);
		const box = (await button.boundingBox())!;
		expect(plain[0]).toBeGreaterThan(box.x);
		const arrow = (await button.locator('svg').boundingBox())!;
		expect(arrow.x + arrow.width).toBeLessThanOrEqual(box.x + box.width);
		expect(plain[2]).toBeLessThanOrEqual(box.x + box.width - 16);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('one very long word wraps, and both copies still line up', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const button = (await open(page)).first();
	await button.evaluate((el) => {
		for (const box of [el, el.querySelector('.fill')!]) {
			const words = [...box.childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim())!;
			words.textContent = 'Donaudampfschifffahrtsgesellschaftskapitän';
		}
	});
	const [plain, coloured] = await bothWords(button);
	expect(coloured).toEqual(plain);
	const box = (await button.boundingBox())!;
	expect(plain[2]).toBeLessThanOrEqual(box.x + box.width);
});
