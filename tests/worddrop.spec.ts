import { expect, test, type Page } from '@playwright/test';

const headline = (page: Page) => page.locator('.wd-room .word-drop');
const own = (page: Page) => page.locator('.wd-own .word-drop');

test('the words are there without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/worddrop');
	await expect(page.getByRole('heading', { name: 'That was your favourite mug' })).toBeVisible();
	await expect(headline(page).locator('.piece').last()).toHaveCSS('opacity', '1');
	await context.close();
});

test('pressing the cat drops new words, one after another', async ({ page }) => {
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: /cat/ }).click();
	await expect(page.getByRole('heading', { name: 'The vase had it coming' })).toBeVisible();
	const starts = await headline(page).locator('.piece').evaluateAll((all) => all.map((piece) => Number(piece.getAnimations()[0]?.effect?.getComputedTiming().delay)));
	expect(starts).toEqual([0, 110, 220, 330, 440]);
	await expect(headline(page).locator('.piece').last()).toHaveCSS('opacity', '1');
});

test('a very long headline takes no longer than about two seconds', async ({ page }) => {
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	await page.getByLabel('Words').fill('Mind the step and also the cat '.repeat(4).slice(0, 120));
	const end = await own(page).locator('.piece').last().evaluate((piece) => Number(piece.getAnimations()[0].effect!.getComputedTiming().endTime));
	expect(end).toBeLessThan(2000);
});

test('with less motion, the words are simply there', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	expect(await page.locator('.piece').evaluateAll((all) => all.filter((piece) => piece.getAnimations().length || getComputedStyle(piece).opacity !== '1').length)).toBe(0);
});

test('words stay whole when the line wraps, and the longest never runs off the page', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 320, height: 740 });
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	const lines = () => own(page).locator('.word').evaluateAll((words) => words.map((word) => new Set([...word.children].map((letter) => Math.round(letter.getBoundingClientRect().top))).size));
	await page.getByLabel('Words').fill('Everybody jumped over the puddles');
	expect(await lines()).toEqual([1, 1, 1, 1, 1]);
	await page.getByLabel('Words').fill('Donaudampfschifffahrtsgesellschaft');
	expect((await lines())[0]).toBeGreaterThan(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('dragging over the headline selects its words once, with their spaces', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	await own(page).scrollIntoViewIfNeeded();
	const first = (await own(page).locator('.piece').first().boundingBox())!;
	const last = (await own(page).locator('.piece').last().boundingBox())!;
	await page.mouse.move(first.x + 1, first.y + first.height / 2);
	await page.mouse.down();
	await page.mouse.move(last.x + last.width - 1, last.y + last.height / 2, { steps: 5 });
	await page.mouse.up();
	expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe('Mind the step');
	// The visible letters are the ones selected, so the highlight shows.
	expect(await own(page).locator('.falling').evaluate((el) => getSelection()!.containsNode(el, true))).toBe(true);
	expect(await own(page).locator('.falling').evaluate((el) => getComputedStyle(el).userSelect || getComputedStyle(el).webkitUserSelect)).not.toBe('none');
});

test('words and letters come in the same order as ordinary text, in any language', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	const letterByLetter = page.getByLabel('Letter by letter');
	await page.addStyleTag({ content: '.wd-own { font-size: 1rem !important; }' }); // So it all fits on one line.
	for (const direction of ['ltr', 'rtl']) {
		await page.evaluate((dir) => (document.documentElement.dir = dir), direction);
		for (const [text, letters] of [['Mind the step', false], ['انتبه إلى الدرج', false], ['שימו לב למדרגה', false], ['שימו לב למדרגה', true], ['אני אוהב Svelte', true]] as const) {
			await page.getByLabel('Words').fill(text);
			await letterByLetter.setChecked(letters);
			const order = await own(page).evaluate((el) => {
				const pieces = [...el.querySelectorAll('.piece')];
				const seen = pieces.map((piece) => piece.getBoundingClientRect().left);
				// The same words as ordinary text, on one line, and where each piece starts in it.
				const plain = document.createElement('span');
				plain.dir = 'auto';
				plain.style.cssText = 'position: absolute; white-space: nowrap';
				plain.textContent = el.querySelector('.plain')!.textContent;
				el.after(plain);
				let from = 0;
				const expected = pieces.map((piece) => {
					const range = document.createRange();
					const start = plain.textContent!.indexOf(piece.textContent!, from);
					from = start + piece.textContent!.length;
					range.setStart(plain.firstChild!, start);
					range.setEnd(plain.firstChild!, from);
					return range.getBoundingClientRect().left;
				});
				plain.remove();
				const rank = (all: number[]) => all.map((x) => all.filter((other) => other < x - 0.5).length).join();
				return [rank(seen), rank(expected)];
			});
			expect(order[0], `${text}, on a ${direction} page`).toBe(order[1]);
		}
	}
});

test('a link keeps its underline, under every letter', async ({ page }) => {
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	await own(page).evaluate((el) => (el.parentElement!.style.textDecoration = 'underline'));
	const lines = await own(page).locator('.piece').evaluateAll((all) => all.map((piece) => getComputedStyle(piece).textDecorationLine));
	expect(new Set(lines)).toEqual(new Set(['underline']));
});
