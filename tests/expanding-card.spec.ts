import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, width: string) {
	await page.goto('/expandingcard', { waitUntil: 'networkidle' });
	const card = page.locator('.ec-section').first().locator('.tfe-expanding-card');
	await card.evaluate((el, width) => {
		const parent = document.createElement('div');
		parent.style.cssText = `position: fixed; inset: 0; z-index: 99999; overflow: auto; background: white`;
		const box = parent.appendChild(document.createElement('div'));
		box.style.cssText = width;
		document.body.append(parent);
		box.append(el.parentElement!);
	}, width);
	const pinned = page.locator('body > div .tfe-expanding-card').last();
	return { card: pinned, front: pinned.locator('summary'), more: pinned.locator('.more') };
}

const boxOf = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;

test('opens to the side when there is room, without moving the front page around', async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 700 });
	const { front, more } = await open(page, 'width: 800px');
	await expect(more).toBeVisible();
	await page.waitForTimeout(600);
	const [first, second] = [await boxOf(front), await boxOf(more)];
	expect(second.x).toBeGreaterThanOrEqual(first.x + first.width - 1);
	const height = first.height;

	await front.click();
	await expect(more).toBeHidden();
	await page.waitForTimeout(600);
	const closed = await boxOf(front);
	expect(closed.width).toBeCloseTo(first.width, 0);
	expect(closed.height).toBeCloseTo(height, 0);
});

test('opens downwards when space is tight, and stays inside it', async ({ page }) => {
	const { card, front, more } = await open(page, 'width: 260px');
	await page.waitForTimeout(600);
	const [first, second, whole] = [await boxOf(front), await boxOf(more), await boxOf(card)];
	expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1);
	expect(whole.width).toBeLessThanOrEqual(261);
	expect(second.x + second.width).toBeLessThanOrEqual(whole.x + whole.width + 1);
});

test('works from the keyboard', async ({ page }) => {
	const { front, more } = await open(page, 'width: 300px');
	await front.focus();
	await page.keyboard.press('Enter');
	await expect(more).toBeHidden();
	await page.keyboard.press('Space');
	await expect(more).toBeVisible();
	await expect(page.locator('.ec-state')).toHaveText('The card is open');
});

test('keeps its width in a row, where its parent asks how wide it wants to be', async ({ page }) => {
	const { card } = await open(page, 'display: inline-flex');
	expect((await boxOf(card)).width).toBeGreaterThan(250);
});

test('fits large text and long words', async ({ page }) => {
	const { card, more } = await open(page, 'width: 300px');
	await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
	await card.evaluate((el) => {
		el.querySelector('h3')!.textContent = 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch';
	});
	await page.waitForTimeout(500);
	await expect(more).toBeVisible();
	expect(await card.evaluate((el) => [...el.querySelectorAll('h3, p')].filter((t) => t.scrollWidth > t.clientWidth + 1).length)).toBe(0);
});

test('cards keep their own colours in dark mode', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/expandingcard', { waitUntil: 'networkidle' });
	const colours = await page
		.locator('.ec-grid .tfe-expanding-card')
		.evaluateAll((cards) => cards.map((card) => getComputedStyle(card).backgroundColor));
	expect(new Set(colours).size).toBe(4);
});

for (const [direction, width] of [['sideways', '800px'], ['downwards', '300px']]) {
	test(`never grows past its final size while it unfolds ${direction}`, async ({ page }) => {
		await page.setViewportSize({ width: 900, height: 700 });
		const { card, front, more } = await open(page, `width: ${width}`);
		await page.waitForTimeout(600);
		const final = await boxOf(card);
		await front.click();
		await expect(more).toBeHidden();
		await page.waitForTimeout(600);
		const tallest = await card.evaluate(async (el) => {
			let tallest = 0;
			const start = performance.now();
			el.querySelector('summary')!.click();
			while (performance.now() - start < 700) {
				tallest = Math.max(tallest, el.getBoundingClientRect().height);
				await new Promise(requestAnimationFrame);
			}
			return tallest;
		});
		expect(tallest).toBeLessThanOrEqual(final.height + 2);
	});
}

for (const [width, fontSize] of [[480, '100%'], [320, '200%']] as const) {
	test(`two cards share a ${width}px row with text at ${fontSize}`, async ({ page }) => {
		const { card } = await open(page, `display: flex; gap: 10px; width: ${width}px`);
		await page.evaluate((size) => (document.documentElement.style.fontSize = size), fontSize);
		const needed = await card.evaluate((el) => {
			const row = el.closest<HTMLElement>('.space')!.parentElement!;
			row.append(el.parentElement!.cloneNode(true));
			return row.scrollWidth;
		});
		expect(needed).toBeLessThanOrEqual(width + 1);
	});
}

test('long text makes the second page taller, not the front', async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 700 });
	const { card, front, more } = await open(page, 'width: 800px');
	const before = await boxOf(front);
	await more.evaluate((el) => (el.textContent = 'A long story, told slowly. '.repeat(100)));
	await page.waitForTimeout(500);
	expect((await boxOf(front)).height).toBeCloseTo(before.height, 0);
	expect((await boxOf(card)).height).toBeGreaterThan(before.height * 2);
});
