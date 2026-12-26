import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, inside = '.film') {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const row = page.locator(`${inside} .tfe-marquee-window`);
	await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(row).toHaveAttribute('data-ready', 'true');
	return row;
}

const middle = async (row: Locator) => {
	const box = (await row.boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Where the row is, in pixels, from 0 to the length of one copy. */
const place = (row: Locator, side: 'x' | 'y' = 'x') =>
	row.evaluate((el, side) => {
		const track = el.querySelector('.tfe-marquee-track')!.getBoundingClientRect();
		return side === 'x' ? track.x : track.y;
	}, side);

/** How far it went between two places. It may have started again on the way. */
async function gone(row: Locator, from: number, side: 'x' | 'y' = 'x') {
	const lap = await row.locator('.tfe-marquee-group').first().evaluate((el, side) => (side === 'x' ? el.getBoundingClientRect().width : el.getBoundingClientRect().height), side);
	const by = (((await place(row, side)) - from) % lap + lap) % lap;
	return by > lap / 2 ? by - lap : by;
}

test('the row follows the hand, both ways', async ({ page }) => {
	const row = await open(page);
	const { x, y } = await middle(row);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const from = await place(row);
	await page.mouse.move(x + 90, y, { steps: 6 });
	expect(await gone(row, from)).toBeCloseTo(90, -0.5);
	await page.mouse.move(x - 60, y, { steps: 6 });
	expect(await gone(row, from)).toBeCloseTo(-60, -0.5);
	await page.mouse.up();
});

test('a fling glides on, and holding still first does not', async ({ page }) => {
	const row = await open(page);
	const { x, y } = await middle(row);
	/** How far it goes in the moment after letting go. On a phone, that's a little even without a fling, as the row is moving again. */
	const glide = async (wait: number) => {
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x - 100, y, { steps: 4 });
		await page.waitForTimeout(wait);
		const from = await place(row);
		await page.mouse.up();
		await page.waitForTimeout(500);
		return Math.abs(await gone(row, from));
	};
	expect(await glide(250)).toBeLessThan(45);
	expect(await glide(0)).toBeGreaterThan(90);
});

test('an upright row that goes the other way is pulled up and down', async ({ page }) => {
	const row = await open(page, '.dates');
	const { x, y } = await middle(row);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const from = await place(row, 'y');
	await page.mouse.move(x, y + 25, { steps: 5 });
	expect(await gone(row, from, 'y')).toBeCloseTo(25, -0.5);
	await page.mouse.up();
});

// It only counts sideways movement, so it hasn't taken hold of the mouse yet when the mouse leaves.
test('press on the row, slip off it and let go below: it moves on, and the mouse no longer pulls it', async ({ page }) => {
	const row = await open(page);
	const { x, y } = await middle(row);
	const { height } = (await row.boundingBox())!;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, y + height, { steps: 4 });
	await page.mouse.up();
	await expect(page.locator('.film [data-held]')).toHaveAttribute('data-held', 'false');

	const from = await place(row);
	await expect.poll(async () => Math.abs(await gone(row, from))).toBeGreaterThan(3); // It's going again.

	await page.mouse.move(x, y);
	const before = await place(row);
	await page.mouse.move(x + 90, y, { steps: 6 });
	expect(Math.abs(await gone(row, before))).toBeLessThan(45);
});

test('a row without draggable stays where it is', async ({ page }) => {
	const quotes = await open(page, '.studio');
	const { x, y } = await middle(quotes);
	await page.mouse.move(x, y);
	await page.waitForTimeout(100);
	const from = await place(quotes);
	await page.mouse.down();
	await page.mouse.move(x + 90, y, { steps: 6 });
	await page.mouse.up();
	expect(Math.abs(await gone(quotes, from))).toBeLessThan(2);
});

test('a link in the row opens on a click, and not at the end of a drag', async ({ page }) => {
	const row = await open(page);
	await row.evaluate((el) => {
		const link = document.createElement('a');
		link.href = '#opened';
		link.style.cssText = 'position: absolute; inset: 0';
		const group = el.querySelector<HTMLElement>('.tfe-marquee-group')!;
		group.style.position = 'relative';
		group.append(link);
	});
	// Somewhere on the first copy, as only that one can be pressed.
	const spot = await row.evaluate((el) => {
		const link = el.querySelector('a')!;
		const { top, height, left, right } = el.getBoundingClientRect();
		for (let x = left + 60; x < right - 60; x += 10) {
			if (document.elementFromPoint(x, top + height / 2) === link && document.elementFromPoint(x + 50, top + height / 2) === link) return { x, y: top + height / 2 };
		}
	});
	const { x, y } = spot!;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 40, y, { steps: 5 });
	await page.mouse.up();
	expect(new URL(page.url()).hash).toBe('');
	await page.waitForTimeout(800);
	await page.mouse.click(x + 40, y);
	await expect(page).toHaveURL(/#opened$/);
});

test('once it is paused, the row is an ordinary list and cannot be dragged', async ({ page }) => {
	const row = await open(page);
	await page.locator('.film').getByRole('button', { name: 'Pause motion' }).click();
	await expect(row).toHaveCSS('overflow-x', 'auto');
	await expect(row).toHaveCSS('touch-action', 'auto');
	await expect(row).toHaveCSS('cursor', 'auto');
	const { x, y } = await middle(row);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 80, y, { steps: 5 });
	await page.mouse.up();
	await page.waitForTimeout(200);
	expect(await row.locator('.tfe-marquee-track').evaluate((el) => el.getAnimations().length)).toBe(0);
	await expect(row).toHaveCSS('overflow-x', 'auto');
});

test('pausing in the middle of a glide stops it', async ({ page }) => {
	const row = await open(page);
	const { x, y } = await middle(row);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 120, y, { steps: 3 });
	await page.mouse.up();
	await page.locator('.film').getByRole('button').evaluate((el) => (el as HTMLElement).click());
	await page.waitForTimeout(150);
	expect(await row.locator('.tfe-marquee-track').evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('a finger swiping the other way still scrolls the page', async ({ page }) => {
	await expect(await open(page)).toHaveCSS('touch-action', /^pan-y pinch-zoom$/);
	await expect(page.locator('.dates .tfe-marquee-window')).toHaveCSS('touch-action', /^pan-x pinch-zoom$/);
	await expect(page.locator('.studio .tfe-marquee-window')).toHaveCSS('touch-action', 'auto');
});

test('with less motion, it is a list to scroll', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/marquee', { waitUntil: 'networkidle' });
	const row = page.locator('.film .tfe-marquee-window');
	await expect(row).toHaveCSS('overflow-x', 'auto');
	await expect(row).toHaveCSS('touch-action', 'auto');
	expect(await row.locator('.tfe-marquee-track').evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('links to MarqueeDraggable, which this replaced, still lead somewhere', async ({ page }) => {
	await page.goto('/marqueedraggable');
	await expect(page).toHaveURL('/marquee');
});
