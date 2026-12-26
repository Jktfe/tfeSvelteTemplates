import { expect, test, type Page } from '@playwright/test';

const hand = (page: Page) => page.locator('.tfe-fan ul');
const status = (page: Page) => page.locator('.tfe-fan [role="status"]');
const button = (page: Page, name: string) => page.locator('.tfe-fan').getByRole('button', { name });

/** Opens the page, and finds the middle of the card that's up. */
async function open(page: Page) {
	await page.goto('/fandeckcarousel', { waitUntil: 'networkidle' });
	await hand(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await hand(page).boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2, bottom: box.y + box.height };
}

/** The angle a card's at, in degrees. */
const angle = (page: Page, card: number) =>
	hand(page).locator('li').nth(card).evaluate((el) => parseFloat(getComputedStyle(el).rotate) || 0);

/** Waits until a card is up, and upright. */
async function settled(page: Page, card: number, words: string) {
	await expect(status(page)).toHaveText(`${words}. ${card + 1} of 7`);
	await expect.poll(() => angle(page, card)).toBeCloseTo(0, 1);
}

test('the buttons bring up the next card, and quick presses all count', async ({ page }) => {
	await open(page);
	await button(page, 'Next').click();
	await button(page, 'Next').click();
	await settled(page, 5, 'The Biscuit');
	await button(page, 'Previous').click();
	await settled(page, 4, 'The Key');
});

test('the card that’s up is on top of the others, and higher', async ({ page }) => {
	const { x, y } = await open(page);
	await button(page, 'Next').click();
	await settled(page, 4, 'The Key');
	expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('li')?.dataset.place, [x, y])).toBe('4');
	const top = (card: number) => hand(page).locator('.tfe-fan-card').nth(card).evaluate((el) => el.getBoundingClientRect().top);
	await expect.poll(async () => (await top(3)) - (await top(4))).toBeGreaterThan(15);
});

test('pulling it sideways swings the whole hand', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 65, y, { steps: 8 });
	// Every card has turned by the same amount.
	await expect.poll(() => angle(page, 3)).toBeLessThan(-5);
	const between = () =>
		hand(page).evaluate((el) => {
			const angles = [3, 6].map((i) => parseFloat(getComputedStyle(el.children[i]).rotate));
			return angles[1] - angles[0];
		});
	await expect.poll(between).toBeCloseTo(27, 1);
	await page.waitForTimeout(150); // They stop before letting go, so it isn't a flick.
	await page.mouse.up();
	await settled(page, 4, 'The Key');
});

test('it can’t be pulled past the last card', async ({ page }) => {
	const { x, y } = await open(page);
	for (let i = 0; i < 3; i++) {
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x - 140, y, { steps: 5 });
		await page.mouse.up();
	}
	await settled(page, 6, 'The Moon');
	await button(page, 'Previous').click();
	await settled(page, 5, 'The Biscuit');
});

test('letting go below the hand lets go of it', async ({ page }) => {
	const { x, y, bottom } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, bottom + 30, { steps: 5 });
	await page.mouse.up();
	await page.mouse.move(x, y);
	await page.mouse.move(x - 120, y, { steps: 5 });
	await settled(page, 3, 'The Parcel');
});

test('press a card in the hand, and it comes up', async ({ page }) => {
	const { x, y } = await open(page);
	const width = await hand(page).locator('li').first().evaluate((el) => (el as HTMLElement).offsetWidth);
	await page.mouse.click(x + width / 2 + 15, y); // The edge of the next one shows, even on a small phone.
	await settled(page, 4, 'The Key');
});

test('with less motion, the cards don’t swing', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await button(page, 'Next').click();
	expect(await angle(page, 4)).toBeCloseTo(0, 1);
	await expect(hand(page).locator('li').first()).toHaveCSS('transition-duration', '0s');
});

test('a finger swings it, and can still scroll the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	const swipe = async (dx: number, dy: number) => {
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
		for (let i = 1; i <= 10; i++) {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
			await page.waitForTimeout(16);
		}
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	await swipe(80, 0);
	await expect(status(page)).toHaveText(/[123] of 7/);
	const words = (await status(page).textContent())!;
	const before = await page.evaluate(() => scrollY);
	await swipe(0, -150);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
	await expect(status(page)).toHaveText(words);
});

test('if the page never hears them let go, it doesn’t stick to the mouse', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	// As a right-click menu does.
	await page.evaluate(() => document.addEventListener('pointerup', (event) => event.stopPropagation(), { capture: true, once: true }));
	await page.mouse.up();
	await page.mouse.move(x - 150, y, { steps: 5 });
	await page.waitForTimeout(300);
	await settled(page, 3, 'The Parcel');
});

test('it looks the same on a site that uses everyday names', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const look = () => page.locator('.tfe-fan').screenshot();
	const before = await look();
	await page.addStyleTag({ content: '.top { position: fixed } .held { display: none }' });
	expect((await look()).equals(before)).toBe(true);
});

test('nothing sticks out of a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	const stage = (await page.locator('.cp-demo__shell').boundingBox())!;
	for (const button of await page.locator('.tfe-fan button').all()) {
		const box = (await button.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(stage.x);
		expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
	}
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the cards are laid out, and none is on top of another', async ({ page }) => {
		await page.goto('/fandeckcarousel');
		await expect(page.locator('.tfe-fan-buttons')).toBeHidden();
		const boxes = await hand(page).locator('li').evaluateAll((all) =>
			all.map((el) => el.getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))
		);
		expect(boxes).toHaveLength(7);
		for (const [i, a] of boxes.entries()) {
			for (const b of boxes.slice(i + 1)) {
				expect(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1).toBe(true);
			}
		}
	});
});
