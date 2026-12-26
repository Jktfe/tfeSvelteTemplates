import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/flipcard', { waitUntil: 'networkidle' });
	return page.locator('.flip-card');
}

/** How far round the card is: 1 facing you, 0 edge-on, -1 facing away. */
const facing = (card: Locator) => card.locator('.tfe-flip-card-inside').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11);

test('pressing the card turns it over, and only one side can be read', async ({ page }) => {
	const card = (await open(page)).first();
	await expect(card).not.toContainText('A clock', { useInnerText: true });
	await card.click({ position: { x: 40, y: 40 } });
	await expect.poll(() => facing(card)).toBeCloseTo(-1);
	await expect(card).toContainText('A clock', { useInnerText: true });
	await expect(card).not.toContainText('What has hands', { useInnerText: true });
});

test('it turns smoothly, and both sides are there while it does', async ({ page }) => {
	const card = (await open(page)).first();
	const seen = await card.evaluate(async (el) => {
		const turning = el.querySelector('.tfe-flip-card-inside')!;
		const sides = [...el.querySelectorAll('.side')];
		el.querySelector('button')!.click();
		const angles: number[] = [];
		let hiddenEarly = false;
		const start = performance.now();
		while (performance.now() - start < 500) {
			await new Promise(requestAnimationFrame);
			const angle = new DOMMatrix(getComputedStyle(turning).transform).m11;
			angles.push(angle);
			if (Math.abs(angle) < 0.99 && sides.some((side) => getComputedStyle(side).visibility === 'hidden')) hiddenEarly = true;
		}
		return { partWay: angles.filter((x) => Math.abs(x) < 0.95).length, hiddenEarly };
	});
	expect(seen.partWay).toBeGreaterThan(3);
	expect(seen.hiddenEarly).toBe(false);
});

test('from the keyboard: the button turns it, and hidden links are skipped', async ({ page }) => {
	const postcard = (await open(page)).last();
	const button = postcard.getByRole('button', { name: 'Turn the postcard over' });
	const link = postcard.getByRole('link', { name: 'All the components' });
	await expect(link).toHaveCount(0); // It's on the side facing away.
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(link).toHaveCount(1);
	await expect(button).toBeFocused();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await expect(postcard.getByRole('img')).toHaveCount(0);
});

test('a link on the back can really be pressed', async ({ page }) => {
	const postcard = (await open(page)).last();
	await postcard.getByRole('button').click();
	await expect.poll(() => facing(postcard)).toBeCloseTo(-1);
	await postcard.getByRole('link', { name: 'All the components' }).click();
	await expect(page).toHaveURL('/components');
});

test('one button can turn every card', async ({ page }) => {
	const cards = await open(page);
	await page.getByRole('button', { name: 'I give up' }).click();
	for (let i = 0; i < 3; i++) await expect.poll(() => facing(cards.nth(i))).toBeCloseTo(-1);
	await page.getByRole('button', { name: 'Hide the answers' }).click();
	await expect.poll(() => facing(cards.first())).toBeCloseTo(1);
});

test('with less motion, it changes sides without turning', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const card = (await open(page)).first();
	await card.getByRole('button').click();
	expect(await card.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	expect(await facing(card)).toBeCloseTo(-1);
});

test('without JavaScript, both sides show', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/flipcard');
	const card = page.locator('.flip-card').first();
	const front = (await card.getByText('What has hands').boundingBox())!;
	const back = (await card.getByText('A clock').boundingBox())!;
	expect(back.y).toBeGreaterThanOrEqual(front.y + front.height - 1);
	await expect(card.locator('button')).toBeHidden();
	await context.close();
});

test('turning never makes a small phone scroll sideways', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const postcard = (await open(page)).last();
	const widest = await postcard.evaluate(async (el) => {
		el.querySelector('button')!.click();
		let widest = 0;
		const start = performance.now();
		while (performance.now() - start < 700) {
			await new Promise(requestAnimationFrame);
			widest = Math.max(widest, document.documentElement.scrollWidth - innerWidth);
		}
		return widest;
	});
	expect(widest).toBeLessThanOrEqual(0);
});

test('the postcard fits with large text on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const postcard = (await open(page)).last();
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	await postcard.getByRole('button').click();
	await expect.poll(() => facing(postcard)).toBeCloseTo(-1);
	const cutOff = await postcard.locator('.back').evaluate((back) => {
		const card = back.getBoundingClientRect();
		return [...back.querySelectorAll('p, address, a')].some((el) => {
			const words = document.createRange();
			words.selectNodeContents(el);
			const { left, right } = words.getBoundingClientRect();
			return left < card.left - 1 || right > card.right + 1;
		});
	});
	expect(cutOff).toBe(false);
});
