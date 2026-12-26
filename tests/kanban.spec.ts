import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/kanban', { waitUntil: 'networkidle' });
	const board = page.locator('.dragon .board');
	await board.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
	return board;
}
const cards = (board: Locator) =>
	board.locator('.column').evaluateAll((all) => all.map((column) => [...column.querySelectorAll<HTMLElement>('.tfe-kanban-card')].map((card) => card.dataset.id).join(' ')));
const card = (board: Locator, id: string) => board.locator(`[data-id="${id}"]`);
const focused = (page: Page) =>
	page.evaluate(() => [document.activeElement!.closest<HTMLElement>('.tfe-kanban-card')?.dataset.id, (document.activeElement as HTMLElement).dataset.does].join(' '));
const START = ['toast candles bonfire letters', 'roof', 'porridge'];

test('arrow keys move a card straight away, and the keyboard goes with it', async ({ page }) => {
	const board = await open(page);
	expect(await cards(board)).toEqual(START);
	await card(board, 'toast').locator('summary').focus();
	await page.keyboard.press('ArrowDown');
	await expect.poll(() => cards(board)).toEqual(['candles toast bonfire letters', 'roof', 'porridge']);
	await expect(board.getByRole('status')).toHaveText('To burn, 2 of 4');
	expect(await focused(page)).toBe('toast move');
	await page.keyboard.press('ArrowRight');
	await expect.poll(() => cards(board)).toEqual(['candles bonfire letters', 'roof toast', 'porridge']);
	await expect.poll(() => focused(page)).toBe('toast move');
	await page.keyboard.press('ArrowLeft');
	await expect.poll(() => cards(board)).toEqual(['candles toast bonfire letters', 'roof', 'porridge']);
	await expect(page.locator('.dragon code')).toHaveText('3');
});

test('left and right swap on a right-to-left page', async ({ page }) => {
	const board = await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	await card(board, 'toast').locator('summary').focus();
	await page.keyboard.press('ArrowLeft');
	await expect.poll(() => cards(board)).toEqual(['candles bonfire letters', 'toast roof', 'porridge']);
});

test('the menu stays open, so three presses of Down go to the bottom, and a fourth does nothing', async ({ page }) => {
	const board = await open(page);
	const toast = card(board, 'toast');
	await toast.locator('summary').click();
	const down = toast.getByRole('button', { name: 'Down' });
	for (let i = 0; i < 3; i++) await down.click();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire letters toast', 'roof', 'porridge']);
	await expect(down).toHaveAttribute('aria-disabled', 'true');
	expect(await focused(page)).toBe('toast down');
	await page.keyboard.press('Enter');
	expect(await focused(page)).toBe('toast down');
	await expect(page.locator('.dragon code')).toHaveText('3');
});

test('a full column says so, and its cards can still leave', async ({ page }) => {
	const board = await open(page);
	await card(board, 'toast').locator('summary').click();
	await card(board, 'toast').getByRole('button', { name: 'Burning' }).click();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire letters', 'toast roof', 'porridge']);

	await card(board, 'candles').locator('summary').click();
	const full = card(board, 'candles').getByRole('button', { name: 'Burning (full)' });
	await expect(full).toHaveAttribute('aria-disabled', 'true');
	await full.click({ force: true });
	await expect(board.getByRole('status')).toHaveText('Burning is full');
	expect(await cards(board)).toEqual(['candles bonfire letters', 'toast roof', 'porridge']);
	await expect(page.locator('.dragon code')).toHaveText('1');

	await card(board, 'roof').locator('summary').click();
	await card(board, 'roof').getByRole('button', { name: 'Burnt' }).click();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire letters', 'toast', 'porridge roof']);
});

test('a card can be seen after it goes to a column off the screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const board = await open(page);
	await card(board, 'toast').locator('summary').click();
	await card(board, 'toast').getByRole('button', { name: 'Burnt' }).click();
	await expect(card(board, 'toast')).toBeInViewport({ ratio: 0.9 });
	await expect(card(board, 'toast').locator('details')).toHaveAttribute('open');
});

test('two quick moves both land, with nothing left in between', async ({ page }) => {
	const board = await open(page);
	await board.evaluate((el) => {
		const press = (id: string) => {
			const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true });
			el.querySelector(`[data-id="${id}"] summary`)!.dispatchEvent(event);
		};
		press('toast');
		setTimeout(() => press('bonfire'), 80);
	});
	await expect.poll(() => cards(board)).toEqual(['candles toast letters bonfire', 'roof', 'porridge']);
	await expect.poll(() => board.locator('.tfe-kanban-card').evaluateAll((all) => all.flatMap((el) => el.getAnimations()).length)).toBe(0);
	const tops = await board.locator('.column').first().locator('.tfe-kanban-card').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
	expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test('cards glide, unless people want less motion', async ({ page }) => {
	const gliding = (board: Locator) =>
		board.evaluate(async (el) => {
			const summary = el.querySelector('.tfe-kanban-card summary')!;
			summary.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
			await new Promise((done) => setTimeout(done, 60));
			return [...el.querySelectorAll('.tfe-kanban-card')].filter((one) => one.getAnimations().length).length;
		});
	expect(await gliding(await open(page))).toBe(2);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await gliding(await open(page))).toBe(0);
});

test('typing in a card works, spaces and arrows included', async ({ page }) => {
	await open(page);
	const box = page.getByRole('textbox', { name: 'Umbrella' });
	await box.fill('');
	await box.pressSequentially('it is wet');
	await box.press('ArrowLeft');
	await expect(box).toHaveValue('it is wet');
	expect((await cards(page.locator('.packing .board')))[0]).toBe('umbrella boots cat');
});

test('a mouse can drag, with a line to show where it will land, but not into a full column', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	const board = await open(page);
	const middle = async (id: string, down = 0.5) => {
		const box = (await card(board, id).boundingBox())!;
		return [box.x + box.width / 2, box.y + box.height * down] as const;
	};
	const drag = async (id: string, to: readonly [number, number]) => {
		const [x, y] = await middle(id, 0.2);
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + 10, y + 5);
		await page.mouse.move(to[0], to[1] - 2, { steps: 5 });
		await page.mouse.move(...to); // A real mouse never jumps, so it says where it is more than once.
	};
	await drag('toast', await middle('bonfire', 0.8));
	await expect(card(board, 'letters')).toHaveClass(/next/);
	await page.mouse.up();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire toast letters', 'roof', 'porridge']);

	await drag('letters', await middle('roof', 0.1));
	await expect(card(board, 'roof')).toHaveClass(/next/);
	await page.mouse.up();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire toast', 'letters roof', 'porridge']);

	await drag('toast', await middle('roof', 0.8));
	await page.mouse.up();
	await expect(board.locator('.dragged, .next, .last')).toHaveCount(0);
	expect(await cards(board)).toEqual(['candles bonfire toast', 'letters roof', 'porridge']);

	// Moving inside a full column is fine, as nothing is added.
	await drag('letters', await middle('roof', 0.9));
	await page.mouse.up();
	await expect.poll(() => cards(board)).toEqual(['candles bonfire toast', 'roof letters', 'porridge']);
	await expect(page.locator('.dragon code')).toHaveText('3');
});

test('a mouse can select words in a box without dragging the card, and still drag it afterwards', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	await open(page);
	const box = page.getByRole('textbox', { name: 'Umbrella' });
	await box.scrollIntoViewIfNeeded();
	const { x, y, height } = (await box.boundingBox())!;
	await page.mouse.move(x + 12, y + height / 2);
	await page.mouse.down();
	await page.mouse.move(x + 90, y + height / 2, { steps: 6 });
	await expect(page.locator('.dragged')).toHaveCount(0);
	await page.mouse.up();
	expect(await box.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!)).toBeGreaterThan(3);

	const board = page.locator('.packing .board');
	await card(board, 'umbrella').dragTo(board.locator('.column').nth(1), { sourcePosition: { x: 200, y: 12 } });
	await expect.poll(() => cards(board)).toEqual(['boots cat', 'umbrella']);
	await expect(board.locator('.dragged, .next, .last')).toHaveCount(0);
});

test('the landing line goes when the card leaves the columns', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	const board = await open(page);
	const toast = (await card(board, 'toast').boundingBox())!;
	const roof = (await card(board, 'roof').boundingBox())!;
	await page.mouse.move(toast.x + 80, toast.y + 10);
	await page.mouse.down();
	await page.mouse.move(roof.x + 80, roof.y + 10, { steps: 5 });
	await page.mouse.move(roof.x + 82, roof.y + 12);
	await expect(board.locator('.next, .last')).toHaveCount(1);
	const { y, height } = (await board.boundingBox())!;
	await page.mouse.move(roof.x + 80, y + height + 10, { steps: 3 });
	await page.mouse.move(roof.x + 82, y + height + 12);
	await expect(board.locator('.next, .last')).toHaveCount(0);
	await page.mouse.up();
	expect(await cards(board)).toEqual(START);
});

test('another app’s own colour names don’t change it', async ({ page }) => {
	const board = await open(page);
	const looks = async () => {
		await card(board, 'toast').locator('summary').focus();
		await page.keyboard.press('Shift');
		return board.evaluate((el) => [
			getComputedStyle(el.querySelector('.tfe-kanban-card')!).backgroundColor,
			getComputedStyle(el.querySelector('summary')!).outlineColor
		]);
	};
	const before = await looks();
	await board.evaluate((el) => {
		for (const name of ['card', 'accent', 'border', 'ring', 'muted', 'input']) el.style.setProperty(`--${name}`, '0 0% 96%');
	});
	expect(await looks()).toEqual(before);
});

test('every button is big enough for a thumb', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'This needs a touch screen.');
	const board = await open(page);
	await card(board, 'toast').locator('summary').tap();
	for (const button of [card(board, 'toast').locator('summary'), ...(await card(board, 'toast').getByRole('button').all())]) {
		expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
