import { expect, test, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/animatedbeam', { waitUntil: 'networkidle' });
	return page.locator('.animated-beam');
}

/** Stops every animation at one moment, as a share of the light's journey. */
const freeze = (page: Page, share: number) =>
	page.locator('.animated-beam').first().evaluate((el, share) => {
		for (const move of el.getAnimations({ subtree: true })) {
			move.pause();
			move.currentTime = share * Number(move.effect!.getTiming().duration);
		}
	}, share);

test('the light runs along the line, and its parts stay together', async ({ page }) => {
	const picture = (await open(page)).first();
	const fronts = () =>
		picture.locator('g').first().locator('.light').evaluateAll((parts) =>
			parts.map((part) => {
				const { strokeDasharray, strokeDashoffset } = getComputedStyle(part);
				return Math.round(parseFloat(strokeDasharray) - parseFloat(strokeDashoffset));
			})
		);
	await freeze(page, 0);
	expect(await fronts()).toEqual([0, 0, 0, 0, 0, 0]);
	await freeze(page, 0.4);
	expect(await fronts()).toEqual([58, 58, 58, 58, 58, 58]);
	await freeze(page, 0.99);
	expect(Math.min(...(await fronts()))).toBeGreaterThan(140); // Even the tail, 45 long, has nearly gone.
});

test('it moves without being asked', async ({ page }) => {
	const picture = (await open(page)).first();
	const where = () => picture.locator('.spark').first().evaluate((el) => getComputedStyle(el).strokeDashoffset);
	const before = await where();
	await expect.poll(where).not.toBe(before);
});

test('what the light reaches jumps, and its label stays clear', async ({ page }) => {
	const picture = (await open(page)).first();
	const phone = picture.locator('li', { has: page.locator('.label', { hasText: 'Your phone' }) }); // Others mention it too, to screen readers.
	const icon = async () => (await phone.locator('.icon').boundingBox())!;
	await freeze(page, 0.5);
	const resting = await icon();
	await freeze(page, 0.08);
	const jumping = await icon();
	expect(jumping.width).toBeGreaterThan(resting.width * 1.1);
	const words = await phone.locator('.label').evaluate((el) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		return range.getBoundingClientRect().top;
	});
	expect(words).toBeGreaterThanOrEqual(jumping.y + jumping.height - 1);
});

test('every line starts and ends at the middle of a circle', async ({ page }) => {
	const picture = (await open(page)).first();
	await freeze(page, 0.5);
	const furthest = await picture.evaluate((el) => {
		const middles = [...el.querySelectorAll('.icon')].map((icon) => {
			const { x, y, width, height } = icon.getBoundingClientRect();
			return { x: x + width / 2, y: y + height / 2 };
		});
		const gaps = [...el.querySelectorAll<SVGPathElement>('.track')].flatMap((line) =>
			[0, line.getTotalLength()].map((length) => {
				const end = line.getPointAtLength(length).matrixTransform(line.getScreenCTM()!);
				return Math.min(...middles.map((middle) => Math.hypot(middle.x - end.x, middle.y - end.y)));
			})
		);
		return Math.max(...gaps);
	});
	expect(furthest).toBeLessThan(2);
});

test('with less motion, the lines are lit and nothing moves', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const picture = (await open(page)).first();
	expect(await picture.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	await expect(picture.locator('.flame').first()).toHaveCSS('stroke-dasharray', 'none');
});

test('on a small phone with large text, no labels touch and nothing sticks out', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const pictures = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	for (const picture of await pictures.all()) {
		const boxes = await picture.locator('.label').evaluateAll((labels) =>
			labels.map((label) => {
				const words = document.createRange();
				words.selectNodeContents(label);
				const { left, right, top, bottom } = words.getBoundingClientRect();
				return { left, right, top, bottom };
			})
		);
		for (const [i, a] of boxes.entries())
			for (const b of boxes.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
		expect(Math.min(...boxes.map((box) => box.left))).toBeGreaterThanOrEqual(0);
		expect(Math.max(...boxes.map((box) => box.right))).toBeLessThanOrEqual(320);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('it works without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/animatedbeam');
	const picture = page.locator('.animated-beam').first();
	await expect(picture.locator('.track')).toHaveCount(5);
	await expect(picture.locator('.spark').first()).toHaveCSS('animation-iteration-count', 'infinite');
	await context.close();
});

test('the demo uses pictures, not emoji', async ({ page }) => {
	const pictures = await open(page);
	for (const picture of await pictures.all()) {
		expect(await picture.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
		await picture.scrollIntoViewIfNeeded();
		const drawn = picture.locator('.icon img');
		await expect(drawn).toHaveCount(await picture.getByRole('listitem').count());
		for (const img of await drawn.all()) await expect(img).toHaveJSProperty('complete', true);
		expect(await drawn.evaluateAll((all) => all.filter((img) => !(img as HTMLImageElement).naturalWidth).length)).toBe(0);
	}
});
