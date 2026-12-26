import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/truefocus', { waitUntil: 'networkidle' });
	const phrase = page.locator('.true-focus').first();
	await phrase.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return phrase;
}

/** How far the frame's middle is from the middle of what it should surround. */
const offCentre = (phrase: Locator, selector: string) =>
	phrase.evaluate((el, selector) => {
		const middle = (part: Element) => {
			const box = part.getBoundingClientRect();
			return [box.x + box.width / 2, box.y + box.height / 2];
		};
		const [frame, target] = [middle(el.querySelector('.frame')!), middle(el.querySelector(selector)!)];
		return Math.hypot(frame[0] - target[0], frame[1] - target[1]);
	}, selector);

test('gives every word a turn, then stops with the whole phrase sharp', async ({ page }) => {
	const phrase = await open(page);
	await expect(phrase).toHaveClass(/whole/, { timeout: 8000 });

	await page.evaluate(() => {
		const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
		new MutationObserver(() => {
			const word = document.querySelector('.true-focus')!.querySelector('.focused')?.textContent ?? 'whole';
			if (seen.at(-1) !== word) seen.push(word);
		}).observe(document.querySelector('.tf-stage')!, { subtree: true, childList: true, attributes: true });
	});
	await page.getByRole('button', { name: 'Play again' }).evaluate((el: HTMLElement) => el.click());
	const seen = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
	await expect.poll(async () => (await seen()).slice(-5), { timeout: 8000 }).toEqual(['Look', 'a', 'little', 'closer', 'whole']);

	for (const word of await phrase.locator('.word').all()) await expect(word).toHaveCSS('filter', 'none');
	await expect.poll(() => offCentre(phrase, '.words')).toBeLessThan(2);
	await page.waitForTimeout(1000);
	await expect(phrase).toHaveClass(/whole/);
});

test('pointing at a word brings the frame to it, on any line', async ({ page, isMobile }) => {
	test.skip(isMobile, 'there is nothing to point with');
	await open(page);
	const poem = page.locator('.true-focus').nth(1);
	await poem.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	for (const name of ['kettle', 'loud,', 'yet.']) {
		const word = poem.locator('.word', { hasText: name });
		await word.hover();
		await expect(word).toHaveClass(/focused/);
		await expect(word).toHaveCSS('filter', 'none');
		await expect.poll(() => offCentre(poem, '.focused')).toBeLessThan(2);
	}
	await expect(poem.locator('.word').first()).toHaveCSS('filter', /blur/);
});

test('stays sharp and still for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const phrase = await open(page);
	await page.waitForTimeout(1000);
	await expect(phrase).toHaveClass(/whole/);
});

test('never widens the page, even while the frame is at an edge', async ({ page }) => {
	await open(page);
	await page.getByLabel('Your words').fill('Extraordinarily long words wrap quite comfortably');
	for (let i = 0; i < 8; i++) {
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		await page.waitForTimeout(400);
	}
});

test('breaks a word that is too long for the space, and only then', async ({ page }) => {
	const phrase = await open(page);
	const fits = () => phrase.evaluate((el) => el.scrollWidth <= el.parentElement!.parentElement!.clientWidth);
	const lines = (n: number) =>
		phrase.locator('.word').nth(n).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));

	await page.getByLabel('Your words').fill('Supercalifragilisticexpialidocious');
	await expect(phrase.locator('.word')).toHaveCount(1);
	const stage = page.locator('.tf-stage').first();
	await stage.evaluate((el) => (el.style.width = '300px'));
	expect(await fits()).toBe(true);
	expect(await lines(0)).toBeGreaterThan(1);

	await page.getByLabel('Your words').fill('Look closer');
	await expect(phrase.locator('.word')).toHaveCount(2);
	expect([await lines(0), await lines(1)]).toEqual([1, 1]);
});
