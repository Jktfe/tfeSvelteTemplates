import { expect, test, type Locator, type Page } from '@playwright/test';

const BREAD = 'The last of the bread, sliced and left alone for one minute';
const DUCK = 'A duck, looking the other way';

test.beforeEach(async ({ page }) => {
	await page.goto('/dotmatrixreveal', { waitUntil: 'networkidle' });
});

const bread = (page: Page) => page.locator('.dot-matrix').first();
const spread = (button: Locator) =>
	button.locator('img').nth(1).evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--tfe-dmr-spread')));

test('a tap or a click shows the second picture, and another puts the first back', async ({ page, hasTouch }) => {
	const button = bread(page);
	const press = () => (hasTouch ? button.tap() : button.click());
	await expect(button).toHaveAccessibleName(BREAD);
	await press();
	await expect(button).toHaveAccessibleName(DUCK);
	await expect.poll(() => spread(button)).toBe(1);
	// The mouse is still on it, and it must go back all the same.
	await press();
	await expect(button).toHaveAccessibleName(BREAD);
	await expect.poll(() => spread(button)).toBe(0);
});

test('a mouse gets a look without pressing', async ({ page, hasTouch }) => {
	test.skip(!!hasTouch, 'no mouse');
	const button = bread(page);
	await button.hover();
	await expect(button).toHaveAccessibleName(DUCK);
	await page.mouse.move(0, 0);
	await expect(button).toHaveAccessibleName(BREAD);
});

test('the keyboard can do it, and a held Enter does it once', async ({ page }) => {
	const button = bread(page);
	await button.focus();
	await page.keyboard.down('Enter');
	await page.keyboard.down('Enter'); // A second keydown is what a held key sends.
	await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	await expect(button).toHaveAccessibleName(DUCK);
	await page.keyboard.press('Space');
	await expect(button).toHaveAccessibleName(BREAD);
});

test('the dots spread across it, and are not just swapped', async ({ page }) => {
	const button = bread(page);
	await button.scrollIntoViewIfNeeded();
	const seen = await button.evaluate(async (el: HTMLElement) => {
		const second = el.querySelectorAll('img')[1];
		const values: number[] = [];
		el.click();
		const start = performance.now();
		while (performance.now() - start < 1000) {
			values.push(Number(getComputedStyle(second).getPropertyValue('--tfe-dmr-spread')));
			await new Promise(requestAnimationFrame);
		}
		return { between: values.filter((v) => v > 0.05 && v < 0.95).length, mask: getComputedStyle(second).maskImage };
	});
	expect(seen.between).toBeGreaterThan(3);
	expect(seen.mask).toContain('radial-gradient');
});

// How many pixels are plainly different. Masking a picture can shift its colours a shade or two.
const different = (page: Page, one: Buffer, two: Buffer) =>
	page.evaluate(
		async (pictures) => {
			const [a, b] = await Promise.all(
				pictures.map(async (data) => {
					const image = new Image();
					image.src = 'data:image/png;base64,' + data;
					await image.decode();
					const canvas = document.createElement('canvas');
					canvas.width = image.width;
					canvas.height = image.height;
					const context = canvas.getContext('2d')!;
					context.drawImage(image, 0, 0);
					return context.getImageData(0, 0, image.width, image.height).data;
				})
			);
			return a.filter((value, i) => Math.abs(value - b[i]) > 32).length;
		},
		[one.toString('base64'), two.toString('base64')]
	);

test('when it has finished, no dots or gaps are left, even from a corner', async ({ page }) => {
	for (const button of await page.locator('.dot-matrix').all()) {
		await button.scrollIntoViewIfNeeded();
		await button.click({ position: { x: 3, y: 3 } });
		await expect.poll(() => spread(button), { timeout: 4000 }).toBe(1);
		await page.mouse.move(0, 0);
		const masked = await button.screenshot();
		await button.locator('img').nth(1).evaluate((el: HTMLElement) => (el.style.maskImage = 'none'));
		// A real gap between dots is thousands of pixels. A sharp edge resampled is a handful.
		expect(await different(page, masked, await button.screenshot())).toBeLessThan(100);
	}
});

test('with less movement the second picture simply appears', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const button = bread(page);
	const second = button.locator('img').nth(1);
	await expect(second).toHaveCSS('opacity', '0');
	await button.click();
	await expect(second).toHaveCSS('opacity', '1');
	await expect(second).toHaveCSS('mask-image', 'none');
});

test('it keeps its shape in a row beside something tall', async ({ page }) => {
	const { width, ratio, before } = await bread(page).evaluate((el) => {
		const box = el.getBoundingClientRect();
		const row = document.createElement('div');
		row.style.cssText = 'display:flex;width:600px';
		const words = document.createElement('p');
		words.style.height = '700px';
		words.textContent = 'Beside it';
		const copy = el.cloneNode(true) as HTMLElement;
		row.append(copy, words);
		el.parentElement!.append(row);
		const now = copy.getBoundingClientRect();
		return { width: now.width, ratio: now.width / now.height, before: box.width / box.height };
	});
	expect(width).toBeGreaterThan(250);
	expect(Math.abs(ratio - before)).toBeLessThan(0.02);
});

test('a browser that has never heard of @property still keeps the second picture hidden', async ({ page }) => {
	// Take the rule off the page, as an older browser would.
	await page.evaluate(() => {
		for (const sheet of document.styleSheets) {
			for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
				if (sheet.cssRules[i].cssText.startsWith('@property --tfe-dmr-spread')) sheet.deleteRule(i);
			}
		}
	});
	const button = bread(page);
	await button.scrollIntoViewIfNeeded();
	const atRest = await button.screenshot();
	await button.locator('img').nth(1).evaluate((el: HTMLElement) => (el.style.visibility = 'hidden'));
	expect(await different(page, atRest, await button.screenshot())).toBeLessThan(100);
});

test('pressing while the circle is still spreading does not make it jump', async ({ page, hasTouch }) => {
	test.skip(!!hasTouch, 'no mouse');
	const button = bread(page);
	await button.scrollIntoViewIfNeeded();
	const box = (await button.boundingBox())!;
	const from = () => button.evaluate((el: HTMLElement) => el.style.getPropertyValue('--dmr-x'));
	await page.mouse.move(box.x + 5, box.y + box.height / 2);
	const before = await from();
	await page.mouse.move(box.x + box.width - 5, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.up();
	expect(await from()).toBe(before);
});

test('the dots are still growing near the end, and not solid half way', async ({ page }) => {
	const button = page.locator('.dot-matrix').nth(1); // The big dots, where a gap is easy to see.
	await button.scrollIntoViewIfNeeded();
	const box = (await button.boundingBox())!;
	const middle = { x: box.x + box.width * 0.4, y: box.y + box.height * 0.4, width: box.width * 0.2, height: box.height * 0.2 };
	const at = async (spread: string) => {
		await button.locator('img').nth(1).evaluate((el: HTMLElement, value) => {
			el.style.transition = 'none';
			el.style.opacity = '1';
			el.style.setProperty('--tfe-dmr-spread', value);
		}, spread);
		return page.screenshot({ clip: middle });
	};
	const partWay = await at('0.7');
	expect(await different(page, partWay, await at('1'))).toBeGreaterThan(100);
});
