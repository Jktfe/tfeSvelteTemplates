import { expect, test } from '@playwright/test';

/**
 * A copied component must not push a narrow page sideways. Each component is
 * mounted alone in a 240px box on /narrowfit/sandbox. Its outermost element
 * must be no wider than that box (a clipped or self-scrolling box is fine, as
 * long as the box itself fits), and the page must not gain a sideways
 * scrollbar. Run at a 320px phone window and at a 1280px desktop window, so a
 * narrow column on a wide page is covered too.
 */
const components = [
	['orbitalring', '.bench > :first-child'],
	['magnetgrid', '.bench > :first-child'],
	['ripplegrid', '.bench > :first-child'],
	['wordcloud', '.bench > :first-child'],
	['crtscreen', '.bench > :first-child'],
	['sankey', '.bench > :first-child']
] as const;

for (const width of [320, 1280]) {
	for (const [name, outer] of components) {
		test(`${name} fits a 240px column in a ${width}px window`, async ({ page }) => {
			await page.setViewportSize({ width, height: 700 });
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.goto(`/narrowfit/sandbox?c=${name}`, { waitUntil: 'networkidle' });
			await page.locator(outer).waitFor({ state: 'attached' });

			const { pageOverflow, spill } = await page.evaluate((sel) => {
				const doc = document.documentElement;
				const el = document.querySelector(sel);
				const bench = document.querySelector('.bench');
				return {
					pageOverflow: doc.scrollWidth - doc.clientWidth,
					// The box itself may not be wider than its column. If it lets its
					// contents hang out (overflow: visible), they count too; a box that
					// clips or scrolls its contents is allowed to hold more than it shows.
					spill:
						el && bench
							? Math.max(
									el.getBoundingClientRect().width,
									getComputedStyle(el).overflowX === 'visible' ? el.scrollWidth : 0
								) - bench.clientWidth
							: 0
				};
			}, outer);

			expect(pageOverflow, 'page scrolls sideways').toBeLessThanOrEqual(1);
			expect(spill, 'component is wider than its column').toBeLessThanOrEqual(1);
		});
	}
}

// Fitting is not enough if a word is cut off to get there: every word has to
// be drawn inside the cloud's own box, in full, at both window sizes.
for (const width of [320, 1280]) {
	test(`wordcloud shows every word in full in a 240px column in a ${width}px window`, async ({ page }) => {
		await page.setViewportSize({ width, height: 700 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/narrowfit/sandbox?c=wordcloud', { waitUntil: 'networkidle' });
		const outside = await page.evaluate(() => {
			const box = document.querySelector('.bench > :first-child')!.getBoundingClientRect();
			return [...document.querySelectorAll('.wordcloud__word')]
				.filter((el) => {
					const r = el.getBoundingClientRect();
					return r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1;
				})
				.map((el) => el.textContent?.trim());
		});
		expect(outside, 'words that stick out of the cloud').toEqual([]);
	});
}

// Fitting must not cost content. RippleGrid cells keep their size and the grid
// scrolls.
test('ripplegrid cells keep their full size in a 240px column', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/narrowfit/sandbox?c=ripplegrid', { waitUntil: 'networkidle' });
	const widths = await page.evaluate(() => [...document.querySelectorAll('.cell')].map((c) => c.getBoundingClientRect().width));
	expect(Math.min(...widths), 'smallest cell').toBeGreaterThanOrEqual(23);
});

test('orbitalring resizing its column raises no errors', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.setViewportSize({ width: 1280, height: 700 });
	await page.goto('/narrowfit/sandbox?c=orbitalring', { waitUntil: 'networkidle' });
	for (const w of [180, 400, 240, 600]) {
		await page.locator('.bench').evaluate((el, width) => (el.style.width = `${width}px`), w);
		await page.waitForTimeout(100);
	}
	expect(errors).toEqual([]);
});

// CRTScreen's fault only showed on a bare 320px page, with no box around it.
test('crtscreen fits a bare 320px page', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/narrowfit/sandbox?c=crtscreen&bare=1', { waitUntil: 'networkidle' });
	const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	expect(over, 'sideways overflow in px').toBeLessThanOrEqual(1);
});

test('ripplegrid arrow keys reach the last column in a 240px box', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 700 });
	await page.goto('/narrowfit/sandbox?c=ripplegrid', { waitUntil: 'networkidle' });
	await page.locator('.cell').first().focus();
	for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowRight');
	const focused = page.locator('.cell:focus');
	// Proves the keys really moved focus along the row to the last column.
	await expect(focused).toHaveAttribute('aria-label', 'Cell row 1 column 20');
	const [cell, bench] = await Promise.all([focused.boundingBox(), page.locator('.bench').boundingBox()]);
	expect(cell!.x + cell!.width, 'focused last cell right edge').toBeLessThanOrEqual(bench!.x + bench!.width + 1);
	expect(cell!.x, 'focused last cell left edge').toBeGreaterThanOrEqual(bench!.x - 1);
	expect(cell!.width).toBeGreaterThanOrEqual(23);
});
