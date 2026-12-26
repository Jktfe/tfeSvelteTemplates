import { expect, test, type Page } from '@playwright/test';

const deck = (page: Page) => page.locator('.tfe-deck');
const top = (page: Page) => deck(page).locator('li:not([aria-hidden])');
const title = (page: Page) => top(page).locator('strong');
const status = (page: Page) => deck(page).getByRole('status');

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/cardstackmotionflip', { waitUntil: 'networkidle' });
	await deck(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return (await top(page).boundingBox())!;
}

type Box = { x: number; y: number; width: number; height: number };

/** Holds the top card, and pulls it sideways. */
async function pull(page: Page, box: Box, distance: number, pause = 200) {
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + distance, y, { steps: 6 });
	await page.waitForTimeout(pause);
}

/** Watches a card for the length of its flight: how far each way it went, and which card was in front half way across. */
const watch = (page: Page, card: string) =>
	deck(page).evaluate(async (el, card) => {
		const item = [...el.querySelectorAll('li')].find((li) => li.querySelector('strong')!.textContent === card)!;
		const start = item.parentElement!.getBoundingClientRect().left;
		const seen: { x: number; z: number }[] = [];
		const until = performance.now() + 900;
		while (performance.now() < until) {
			seen.push({ x: Math.round(item.getBoundingClientRect().left - start), z: Number(getComputedStyle(item).zIndex) });
			await new Promise(requestAnimationFrame);
		}
		return { left: Math.min(...seen.map(({ x }) => x)), right: Math.max(...seen.map(({ x }) => x)), first: seen[0].z, last: seen.at(-1)!.z };
	}, card);

test('the card stays under the pointer while you drag it', async ({ page }) => {
	const box = await open(page);
	await pull(page, box, 60);
	const now = (await top(page).boundingBox())!;
	// It leans a little too, so go by its middle.
	expect(Math.abs(now.x + now.width / 2 - (box.x + box.width / 2) - 60)).toBeLessThan(12);
	await page.mouse.up();
});

for (const [way, side] of [['left', -1], ['right', 1]] as const) {
	test(`pull it far enough to the ${way}, and it flies off that way and goes to the back`, async ({ page }) => {
		const box = await open(page);
		await pull(page, box, side * box.width * 0.4);
		await page.mouse.up();
		const { left, right, last } = await watch(page, 'The mountain');
		if (side < 0) expect(left).toBeLessThan(-box.width * 0.6);
		else expect(right).toBeGreaterThan(box.width * 0.6);
		expect(last).toBe(1); // At the back.
		await expect(title(page)).toHaveText('The beach');
		await expect(status(page)).toContainText('2 of 6');
	});
}

test('pull it a little way, and it slides back', async ({ page }) => {
	const box = await open(page);
	await pull(page, box, 40);
	await page.mouse.up();
	await expect(title(page)).toHaveText('The mountain');
	await expect.poll(async () => Math.round((await top(page).boundingBox())!.x)).toBe(Math.round(box.x));
});

test('pull it up or down, and nothing happens', async ({ page }) => {
	const box = await open(page);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 150, { steps: 6 });
	expect(Math.round((await top(page).boundingBox())!.y)).toBe(Math.round(box.y));
	await page.mouse.up();
	await expect(title(page)).toHaveText('The mountain');
});

test('Previous brings back the card that Next sent away', async ({ page }) => {
	await open(page);
	await deck(page).getByRole('button', { name: 'Next' }).click();
	await expect(title(page)).toHaveText('The beach');
	await page.waitForTimeout(700);
	await deck(page).getByRole('button', { name: 'Previous' }).click();
	const { left, last } = await watch(page, 'The mountain');
	expect(left).toBeLessThan(-100);
	expect(last).toBe(6); // On top.
	await expect(title(page)).toHaveText('The mountain');
});

test('quick presses all count, and the deck ends up tidy', async ({ page }) => {
	await open(page);
	const next = deck(page).getByRole('button', { name: 'Next' });
	await next.focus();
	for (let i = 0; i < 8; i++) await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('3 of 6');
	await expect(next).toBeFocused();
	await expect.poll(() => deck(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	const order = await deck(page).locator('li').evaluateAll((all) => all.map((li) => getComputedStyle(li).zIndex).join());
	expect(order).toBe('2,1,6,5,4,3');
});

test('with less motion, cards change places without flying', async ({ page }) => {
	await open(page, 'reduce');
	await deck(page).getByRole('button', { name: 'Next' }).click();
	const { left, right } = await watch(page, 'The mountain');
	expect(left).toBeGreaterThanOrEqual(0);
	expect(right).toBeLessThan(40);
	await expect(title(page)).toHaveText('The beach');
});

test('a sideways swipe moves the card, and a swipe up scrolls the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	const box = await open(page);
	const session = await page.context().newCDPSession(page);
	const swipe = (distance: object) =>
		session.send('Input.synthesizeScrollGesture', { x: box.x + box.width / 2, y: box.y + box.height * 0.6, gestureSourceType: 'touch', ...distance });
	await swipe({ xDistance: -200 });
	await expect(title(page)).toHaveText('The beach');
	const before = await page.evaluate(() => scrollY);
	await swipe({ yDistance: -200 });
	expect((await page.evaluate(() => scrollY)) - before).toBeGreaterThan(100);
	await expect(title(page)).toHaveText('The beach');
});

test('on a small phone with large text, the card fills the width and nothing sticks out', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
	const card = (await top(page).boundingBox())!;
	const space = (await deck(page).boundingBox())!;
	expect(card.width).toBeCloseTo(space.width, 0);
	await deck(page).getByRole('button', { name: 'Next' }).click();
	await page.waitForTimeout(250); // Half way through a flight.
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	// The words have to fit on the card, or their tops would be cut off.
	const cut = await deck(page).locator('li').evaluateAll((all) => all.filter((li) => li.querySelector<HTMLElement>('.tfe-deck-words')!.offsetTop < 0).length);
	expect(cut).toBe(0);
	const heights = await deck(page).locator('li').evaluateAll((all) => all.map((li) => (li as HTMLElement).offsetHeight));
	expect(new Set(heights).size).toBe(1);
});

test('without JavaScript, every card is there to read', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/cardstackmotionflip');
	const boxes = await deck(page).locator('li').evaluateAll((all) => all.map((li) => li.getBoundingClientRect()).map(({ x, y }) => `${x},${y}`));
	expect(new Set(boxes).size).toBe(6);
	for (const words of await deck(page).locator('.tfe-deck-words').all()) await expect(words).toHaveCSS('opacity', '1');
	await context.close();
});
