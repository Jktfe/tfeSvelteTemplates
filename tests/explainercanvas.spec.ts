import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
	await page.goto('/explainercanvas', { waitUntil: 'networkidle' });
	const wall = page.getByRole('region', { name: 'Who let the goose in?' });
	await wall.scrollIntoViewIfNeeded();
	return { wall, board: wall.locator('.tfe-explainer-board'), openCard: wall.locator('details[open]') };
};

/** A phone shows a list, without dragging or a button. */
const isBoard = (page: Page) => page.viewportSize()!.width > 800;

test('following a thread opens the next card, shuts the last, and takes the keyboard there', async ({ page }) => {
	const { wall, openCard } = await open(page);
	await wall.locator('summary', { hasText: 'The goose' }).focus();
	await page.keyboard.press('Enter');
	await expect(openCard).toContainText('It has declined to comment.');

	await openCard.getByRole('link', { name: 'The back door' }).focus();
	await page.keyboard.press('Enter');
	await expect(openCard).toHaveCount(1);
	await expect(openCard).toContainText('Not forced.');
	await expect(wall.locator('summary', { hasText: 'The back door' })).toBeFocused();
	await expect(openCard.locator('a')).toBeInViewport({ ratio: 1 });
});

test('the threads of the open card light up, and go out when it shuts', async ({ page }) => {
	const { wall } = await open(page);
	const goose = wall.locator('summary', { hasText: 'The goose' });
	await goose.click();
	await expect(wall.locator('path.tfe-explainer-lit')).toHaveCount(4);
	await goose.click();
	await expect(wall.locator('path.tfe-explainer-lit')).toHaveCount(0);
});

test('nothing you can press is inside something else you can press', async ({ page }) => {
	const { wall } = await open(page);
	await expect(wall.locator('summary')).toHaveCount(8);
	await expect(wall.locator('summary, a, button').locator('a, button, summary, [tabindex], [role=button]')).toHaveCount(0);
});

test('a mouse drags the bare board, and leaves the words on a card alone', async ({ page }) => {
	test.skip(!isBoard(page), 'A list doesn’t need dragging.');
	const { wall, board, openCard } = await open(page);
	await wall.getByRole('button', { name: 'See it all' }).click(); // It starts zoomed out.
	const box = (await board.boundingBox())!;
	const left = () => board.evaluate((element) => Math.round(element.scrollLeft));

	await page.mouse.move(box.x + 282, box.y + 150);
	await page.mouse.down();
	await page.mouse.move(box.x + 250, box.y + 150);
	await page.mouse.move(box.x + 182, box.y + 150);
	expect(await left()).toBe(100);
	await page.mouse.up();
	await page.mouse.move(box.x + 300, box.y + 150);
	expect(await left()).toBe(100);

	// Without motion, or the card could still be sliding while the mouse moves.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await board.locator('summary', { hasText: 'The goose' }).click();
	await expect(openCard.locator('a').last()).toBeInViewport({ ratio: 1 });
	const before = await left();
	const words = (await openCard.locator('p').boundingBox())!;
	await page.mouse.move(words.x + 5, words.y + 12);
	await page.mouse.down();
	await page.mouse.move(words.x + 150, words.y + 12);
	await page.mouse.up();
	expect(await left()).toBe(before);
	expect(await page.evaluate(() => String(getSelection()))).toContain('ound in');
});

test('a quick drag isn’t cut short by landing on a photograph', async ({ page }) => {
	test.skip(!isBoard(page), 'A list doesn’t need dragging.');
	const { wall, board } = await open(page);
	await wall.getByRole('button', { name: 'See it all' }).click(); // It starts zoomed out.
	const box = (await board.boundingBox())!;
	const left = () => board.evaluate((element) => Math.round(element.scrollLeft));

	await page.mouse.move(box.x + 548, box.y + 150); // Just right of the goose.
	await page.mouse.down();
	await page.mouse.move(box.x + 470, box.y + 150);
	await page.mouse.move(box.x + 450, box.y + 150);
	await page.mouse.move(box.x + 428, box.y + 150);
	expect(await left()).toBe(120);
	await page.mouse.up();
	await page.mouse.move(box.x + 500, box.y + 150);
	expect(await left()).toBe(120);
});

test('Tab brings the whole card into view, and leaves the size alone', async ({ page }) => {
	test.skip(!isBoard(page), 'A list doesn’t need this.');
	const { wall } = await open(page);
	const door = wall.locator('details', { hasText: 'The back door' }).nth(1);
	const button = wall.getByRole('button', { name: 'See it all' });

	await wall.locator('summary', { hasText: 'The kitchen' }).focus();
	await page.keyboard.press('Tab');
	await expect(door.locator('summary')).toBeFocused();
	await expect(button).toHaveAttribute('aria-pressed', 'true');

	await button.click();
	await wall.locator('summary', { hasText: 'The kitchen' }).focus();
	await page.keyboard.press('Tab');
	await expect(door.locator('summary')).toBeFocused();
	await expect
		.poll(() =>
			door.evaluate((card) => {
				const board = card.closest('.tfe-explainer-board')!.getBoundingClientRect();
				return board.right - card.getBoundingClientRect().right;
			})
		)
		.toBeGreaterThanOrEqual(0);
});

test('it starts with every card in view, and opening one goes in to full size', async ({ page }) => {
	test.skip(!isBoard(page), 'A list shows it all already.');
	const { wall, board, openCard } = await open(page);
	const button = wall.getByRole('button', { name: 'See it all' });
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	const overflow = await board.evaluate((element) => [
		element.scrollWidth - element.clientWidth,
		element.scrollHeight - element.clientHeight
	]);
	expect(Math.max(...overflow)).toBeLessThanOrEqual(1);
	const [left, right] = await board.evaluate((element) => {
		const [outer, inner] = [element, element.firstElementChild!].map((box) => box.getBoundingClientRect());
		return [inner.left - outer.left, outer.right - inner.right];
	});
	expect(left).toBeCloseTo(right, 0);

	await wall.locator('summary', { hasText: 'The spare key' }).click();
	await expect(button).toHaveAttribute('aria-pressed', 'false');
	await expect(openCard.locator('a')).toBeInViewport({ ratio: 1 });

	await button.click();
	await openCard.locator('a').click();
	await expect(button).toHaveAttribute('aria-pressed', 'false');
	await expect(openCard).toContainText('Pond mud');
	await expect(openCard.locator('a')).toBeInViewport({ ratio: 1 });
});

test('with little room it’s a list, going by the board and not the window', async ({ page }) => {
	const { wall } = await open(page);
	await wall.evaluate((element) => (element.parentElement!.style.width = '320px'));
	await expect(wall.locator('svg')).toBeHidden();
	await expect(wall.getByRole('button', { name: 'See it all' })).toBeHidden();
	const [first, second] = await Promise.all([0, 1].map((n) => wall.locator('details').nth(n).boundingBox()));
	expect(second!.x).toBe(first!.x);
	expect(second!.y).toBeGreaterThan(first!.y + first!.height);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the cards and threads are there, and a link opens the next card', async ({ page }) => {
		await page.goto('/explainercanvas');
		const wall = page.locator('.tfe-explainer').first();
		await expect(wall.locator('path')).toHaveCount(10);
		await expect(wall.getByRole('button', { name: 'See it all' })).toBeHidden();
		await wall.locator('summary', { hasText: 'The goose' }).click();
		await wall.locator('details[open] a', { hasText: 'The back door' }).click();
		await expect(wall.locator('details', { hasText: 'Not forced.' })).toHaveAttribute('open');
	});
});
