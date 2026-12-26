import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const slider = page.locator('.porridge .range-slider');
	await slider.scrollIntoViewIfNeeded();
	const low = slider.getByRole('slider', { name: 'Goldilocks likes it, coolest' });
	const high = slider.getByRole('slider', { name: 'Goldilocks likes it, hottest' });
	const ends = async () => [await low.inputValue(), await high.inputValue()].map(Number);

	/** Where a number is on the screen. The middle of a handle can't reach the very end of the line. */
	const at = async (number: number) => {
		const box = (await slider.locator('.line').boundingBox())!;
		const along = 12 + (box.width - 24) * (number / 100);
		const backwards = await slider.evaluate((el) => getComputedStyle(el).direction === 'rtl');
		return [backwards ? box.x + box.width - along : box.x + along, box.y + box.height / 2] as const;
	};
	const press = async (number: number) => page.mouse.click(...(await at(number)));
	/** `nudge` starts a little to the left or right of the middle of the handle. */
	const drag = async (from: number, to: number, nudge = 0) => {
		const [x, y] = await at(from);
		await page.mouse.move(x + nudge, y);
		await page.mouse.down();
		await page.mouse.move(...(await at(to)), { steps: 5 });
		await page.mouse.up();
	};
	const near = async (low: number, high: number) => {
		const [a, b] = await ends();
		expect(Math.abs(a - low), `${a} should be about ${low}`).toBeLessThanOrEqual(2);
		expect(Math.abs(b - high), `${b} should be about ${high}`).toBeLessThanOrEqual(2);
	};
	return { slider, low, high, ends, press, drag, near };
}

test('a press goes to the nearest handle', async ({ page }) => {
	const { press, near } = await open(page);
	await near(40, 60);
	await press(20);
	await near(20, 60);
	await press(90);
	await near(20, 90);
	await press(50);
	await near(50, 90);
});

test('a handle stops when it meets the other one', async ({ page }) => {
	const { drag, ends } = await open(page);
	await drag(40, 90);
	expect(await ends()).toEqual([60, 60]);
});

for (const middle of [0, 8, 50, 92, 100]) {
	test(`two handles together at ${middle} come apart whichever way you pull, from anywhere on them`, async ({ page }) => {
		const { low, high, drag, ends, near } = await open(page);
		const together = async () => {
			// Apart first, so that neither gets in the other's way.
			await low.fill('0');
			await high.fill('100');
			if (middle > 50) await low.fill(`${middle}`);
			await high.fill(`${middle}`);
			await low.fill(`${middle}`);
			expect(await ends()).toEqual([middle, middle]);
		};
		for (const nudge of [-8, 0, 8]) {
			if (middle > 0) {
				await together();
				await drag(middle, 0, nudge);
				await near(0, middle);
			}
			if (middle < 100) {
				await together();
				await drag(middle, 100, nudge);
				await near(middle, 100);
			}
		}
	});
}

test('one pull can change its mind, and the keyboard is back to normal after it', async ({ page }) => {
	const { slider, low, high, ends, near } = await open(page);
	await high.fill('50');
	await low.fill('50');
	const box = (await slider.locator('.line').boundingBox())!;
	const at = (number: number) => [box.x + 12 + (box.width - 24) * (number / 100), box.y + box.height / 2] as const;
	await page.mouse.move(...at(50));
	await page.mouse.down();
	await page.mouse.move(...at(20), { steps: 4 });
	await near(20, 50);
	await page.mouse.move(...at(80), { steps: 4 });
	await near(50, 80);
	await page.mouse.up();
	await low.focus();
	await page.keyboard.press('ArrowRight');
	await low.press('End');
	const [a, b] = await ends();
	expect(a).toBe(b);
	await near(80, 80);
});

test('it all turns round on a right-to-left page', async ({ page }) => {
	const { press, near, low } = await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	await press(20);
	await press(75);
	await near(20, 75);
	const before = Number(await low.inputValue());
	await low.focus();
	// Not left and right: WebKit's own range inputs don't turn those round, and we leave them to the browser.
	await page.keyboard.press('ArrowUp');
	expect(Number(await low.inputValue())).toBe(before + 1);
	await page.keyboard.press('ArrowDown');
	expect(Number(await low.inputValue())).toBe(before);
});

test('the keyboard’s outline is whole, even with both handles in one place', async ({ page }) => {
	const { slider, low, high } = await open(page);
	await low.fill('60');
	for (const [handle, i] of [[low, 0], [high, 1]] as const) {
		await handle.focus();
		await page.keyboard.press('Shift');
		const halo = slider.locator('.halo').nth(i);
		await expect(halo).toHaveCSS('outline-style', 'solid');
		await expect(halo).toHaveCSS('clip-path', 'none');
		// Around the handle, which is 24px wide and 60% of the way along.
		const line = (await slider.locator('.line').boundingBox())!;
		expect((await halo.boundingBox())!.x - line.x).toBeCloseTo((line.width - 24) * 0.6, 0);
	}
	// Tailwind has a class called "ring", and once drew a pale one here.
	await expect(slider.locator('.halo').first()).toHaveCSS('box-shadow', 'none');
});

test('a form gets both numbers, and a reset button takes both back', async ({ page }) => {
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const form = page.locator('.demo form');
	const [low, high] = await form.getByRole('slider').all();
	await high.focus();
	await page.keyboard.press('End');
	await low.focus();
	await page.keyboard.press('End');
	await form.getByRole('button', { name: 'Find me a cave' }).click();
	await expect(form.getByRole('status')).toHaveText('Looking between 200 and 200');
	await form.getByRole('button', { name: 'Start again' }).click();
	await expect(form.locator('.range-slider')).toContainText('40 gold – 120 gold');
	await expect(low).toHaveValue('40');
	await expect(high).toHaveValue('120');
});

test('Goldilocks eats what she can', async ({ page }) => {
	const { low, high } = await open(page);
	const ending = page.locator('.ending');
	await expect(ending).toContainText('One bowl gone');
	await low.fill('0');
	await high.fill('100');
	await expect(ending).toContainText('All three!');
	await high.fill('5');
	await expect(ending).toContainText('goes home hungry');
});

test('it’s tall enough for a thumb, and nothing sticks out at 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const { slider, low } = await open(page);
	expect((await slider.locator('.line').boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await low.fill('0');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('at 320px, the numbers stay on one line and the label wraps instead', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	for (const slider of await page.locator('.demo .range-slider').all()) {
		const lines = await slider.locator('.words [aria-hidden]').evaluate((el) => {
			const range = document.createRange();
			range.selectNodeContents(el);
			return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
		});
		expect(lines).toBe(1);
	}
});
