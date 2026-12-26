import { expect, test, type Page } from '@playwright/test';

const kitchen = (page: Page) => page.locator('.kitchen');

/** The clock only moves when a test says so. */
async function open(page: Page) {
	await page.clock.install();
	await page.goto('/countdown', { waitUntil: 'networkidle' });
	await page.clock.pauseAt(new Date(Date.now() + 60_000));
	await kitchen(page).getByRole('button').click();
}

test('it counts down, and the toast pops', async ({ page }) => {
	await open(page);
	const number = kitchen(page).locator('.spoken');
	await expect(number).toHaveText('10');
	await page.clock.runFor(3000);
	await expect(number).toHaveText('7');
	await page.clock.runFor(7000);
	await expect(kitchen(page).getByRole('status')).toContainText('Ding!');
	await expect(kitchen(page).getByRole('timer')).toHaveCount(0);

	await kitchen(page).getByRole('button', { name: 'More toast' }).click();
	await expect(number).toHaveText('10');
});

test('starting again never shows 11 first', async ({ page }) => {
	await open(page);
	// Press it in between two looks at the clock, and nothing can correct the number afterwards.
	for (const wait of [150, 1130, 2070]) {
		await page.clock.runFor(wait);
		await kitchen(page).getByRole('button').click();
		await expect(kitchen(page).locator('.spoken')).toHaveText('10');
	}
});

test('it is still right after the laptop has been asleep', async ({ page }) => {
	await open(page);
	await page.clock.fastForward(8000);
	await expect(kitchen(page).locator('.spoken')).toHaveText('2');
});

test('a new number flips, and then the flaps go away', async ({ page }) => {
	await page.goto('/countdown', { waitUntil: 'networkidle' });
	const seconds = page.locator('.cat .tfe-countdown-card').last();
	await expect.poll(() => seconds.evaluate((el) => el.getAnimations({ subtree: true }).length), { intervals: [50] }).toBeGreaterThan(0);
	await expect.poll(() => seconds.evaluate((el) => el.getAnimations({ subtree: true }).length), { intervals: [50] }).toBe(0);
});

test('with less motion, nothing flips', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await page.clock.runFor(1000);
	await expect(kitchen(page).locator('.spoken')).toHaveText('9');
	expect(await kitchen(page).evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => /fall|land|stay/.test((a as CSSAnimation).animationName ?? '')).length)).toBe(0);
	await expect(kitchen(page).locator('.flap').first()).toBeHidden();
});

test('all four cards fit on one row of a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/countdown', { waitUntil: 'networkidle' });
	const tops = await page.locator('.cdd section').nth(1).locator('.tfe-countdown-card').evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().top)));
	expect(tops).toHaveLength(4);
	expect(new Set(tops).size).toBe(1);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the hidden numbers add no empty space when it is inside a scrolling box', async ({ page }) => {
	await page.goto('/countdown', { waitUntil: 'networkidle' });
	const extra = await page.evaluate(() => {
		const box = document.createElement('div');
		box.style.cssText = 'height: 200px; overflow: auto';
		const tall = document.createElement('div');
		tall.style.height = '5000px';
		document.body.append(box);
		const before = document.documentElement.scrollHeight;
		box.append(tall, document.querySelector('.countdown')!);
		return document.documentElement.scrollHeight - before;
	});
	expect(extra).toBeLessThanOrEqual(0);
});
