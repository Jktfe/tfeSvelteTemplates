import { expect, test, type Page } from '@playwright/test';

const grid = (page: Page) => page.getByRole('region', { name: 'Lost property' });

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/shufflegrid', { waitUntil: 'networkidle' });
}

/** Presses buttons at the times given, and watches every card until a second after the last one. */
const watch = (page: Page, presses: [name: string, at: number][]) =>
	grid(page).evaluate(async (el, presses) => {
		const last = new Map<Element, { x: number; y: number }>();
		const start = performance.now();
		const steps: number[] = [];
		const tall = el.querySelector('ul')!.clientHeight; // With every card showing.
		let pressed = start; // A busy computer can press late, so count from the last press.
		let frame = start;
		let furthest = 0;
		let moved = 0;
		while (presses.length || performance.now() - pressed < 1000) {
			while (presses.length && performance.now() - start >= presses[0][1]) {
				const [name] = presses.shift()!;
				[...el.querySelectorAll('button')].find((button) => button.textContent!.trim().startsWith(name))!.click();
				pressed = performance.now();
			}
			await new Promise(requestAnimationFrame);
			const slow = performance.now() - frame > 40; // A busy computer isn't a jump.
			frame = performance.now();
			const { left, top } = el.getBoundingClientRect();
			for (const card of el.querySelectorAll('li')) {
				const box = card.getBoundingClientRect();
				const now = { x: box.left - left, y: box.top - top };
				const before = last.get(card);
				if (before) {
					const step = Math.hypot(now.x - before.x, now.y - before.y);
					if (!slow) furthest = Math.max(furthest, step / tall);
					moved += step;
					if (step > 1) steps.push(step);
				}
				last.set(card, now);
			}
		}
		const cards = [...el.querySelectorAll('li')];
		return {
			moved,
			frames: steps.length,
			furthest,
			faint: cards.filter((card) => getComputedStyle(card).opacity !== '1' || getComputedStyle(card).transform !== 'none').length,
			titles: cards.map((card) => card.querySelector('strong')!.textContent)
		};
	}, presses);

test('cards that stay glide to their new places', async ({ page }) => {
	await open(page);
	const { frames, moved, titles, faint } = await watch(page, [['Alive', 0]]);
	expect(titles).toEqual(['A tortoise', 'A parrot']);
	expect(moved).toBeGreaterThan(100);
	expect(frames).toBeGreaterThan(5);
	expect(faint).toBe(0);
});

test('pressing quickly never makes a card jump, or leaves one faint', async ({ page }) => {
	await open(page);
	const { furthest, titles, faint } = await watch(page, [
		['Musical', 0],
		['All', 120],
		['Alive', 240],
		['All', 360],
		['Musical', 480]
	]);
	expect(titles).toEqual(['A trombone', 'A drum', 'A parrot']);
	expect(faint).toBe(0);
	// Gliding all the way down takes about 20 frames. A jump covers it in one.
	expect(furthest).toBeLessThan(0.3);
});

test('nothing moves for people who’ve asked for less motion', async ({ page }) => {
	await open(page, 'reduce');
	const running = await grid(page).evaluate(async (el) => {
		[...el.querySelectorAll('button')].at(-2)!.click();
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
		return [...el.querySelectorAll('li')].filter((card) => getComputedStyle(card).transform !== 'none' || getComputedStyle(card).opacity !== '1').length;
	});
	expect(running).toBe(0);
	await expect(grid(page).getByRole('status')).toHaveText('2 of 10');
});

test('the keyboard chooses a filter and stays on its button', async ({ page }) => {
	await open(page);
	const gloves = grid(page).getByRole('button', { name: /^Gloves/ });
	await gloves.focus();
	await page.keyboard.press('Enter');
	await expect(grid(page).getByRole('listitem')).toHaveCount(3);
	await expect(gloves).toBeFocused();
	await expect(gloves).toHaveAttribute('aria-pressed', 'true');
});

test('a card with an href opens its page', async ({ page }) => {
	await open(page);
	await page.getByRole('region', { name: 'Other components' }).getByRole('link', { name: /FlowChart/ }).click();
	await expect(page).toHaveURL(/\/flowchart$/);
});

test('it fits a small phone, with text twice the size', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await grid(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
	for (const button of await grid(page).getByRole('button').all()) {
		expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}
});

test('every card is there without JavaScript', async ({ browser }) => {
	const page = await browser.newPage({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
	await page.goto('/shufflegrid');
	await expect(grid(page).getByRole('listitem')).toHaveCount(10);
	await expect(grid(page).getByText('A tortoise')).toBeVisible();
	await page.close();
});

test('a light section on a dark page stays light, and it’s always a list', async ({ page }) => {
	await open(page);
	const card = await grid(page).evaluate((el) => {
		document.documentElement.dataset.theme = 'dark';
		el.parentElement!.dataset.theme = 'light';
		return getComputedStyle(el.querySelector('.tfe-shuffle-card')!).backgroundColor;
	});
	expect(card).toBe('rgb(255, 255, 255)');
	// Safari forgets that it's a list when the bullets go, unless it's told.
	await expect(grid(page).locator('ul')).toHaveAttribute('role', 'list');
});

test('links to FilterGrid, its old name, still lead here', async ({ page }) => {
	await page.goto('/filtergrid');
	await expect(page).toHaveURL('/shufflegrid');
});
