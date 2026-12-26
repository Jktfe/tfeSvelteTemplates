import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
	await page.goto('/wavetext', { waitUntil: 'networkidle' });
	return page.locator('.wtd-sea .wave');
};
/** Where every letter is right now. */
const pose = (page: Page) => page.locator('.wtd-sea .letter').evaluateAll((all) => all.map((el) => getComputedStyle(el).translate + getComputedStyle(el).rotate).join());
/** Whether the letters move over a moment. */
const moves = async (page: Page) => {
	const before = await pose(page);
	await page.waitForTimeout(250);
	return before !== (await pose(page));
};

test('at rest it holds the shape of a wave', async ({ page }) => {
	await open(page);
	const heights = await page.locator('.wtd-sea .letter').evaluateAll((all) => all.map((el) => parseFloat(getComputedStyle(el).translate.split(' ')[1] ?? '0')));
	expect(heights[0]).toBeGreaterThan(0); // Below the middle…
	expect(heights[5]).toBeLessThan(0); // …and half a wave later, above it.
	expect(await moves(page)).toBe(false);
});

test('it moves while you point at it, and stops when you leave', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Touch screens have no pointer to hover with.');
	const wave = await open(page);
	const hovers = await page.evaluate(() => matchMedia('(hover: hover)').matches);
	await wave.hover();
	expect(await moves(page)).toBe(hovers);
	await page.mouse.move(1, 1);
	await expect.poll(() => moves(page)).toBe(false); // Safari takes a moment to settle.
});

test('the button keeps it moving, and stops it', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Make waves' }).click();
	expect(await moves(page)).toBe(true);
	await page.getByRole('button', { name: 'Calm the sea' }).click();
	await page.mouse.move(1, 1);
	await expect.poll(() => moves(page)).toBe(false);
});

test('new letters join the wave where it is', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Make waves' }).click();
	await page.waitForTimeout(700); // It has to have moved for this to go wrong.
	await page.getByRole('button', { name: 'Calm the sea' }).click();
	await page.mouse.move(1, 1);
	await page.getByLabel('Words').fill('Gone for a paddle today');
	await expect.poll(() => moves(page)).toBe(false);
	// Letters 12 places apart are one whole wave apart, so they should be at the same height.
	const heights = await page.locator('.wtd-sea .letter').evaluateAll((all) =>
		all.map((el) => [Number((el as HTMLElement).style.getPropertyValue('--place')), parseFloat(getComputedStyle(el).translate.split(' ')[1] ?? '0')])
	);
	const at = new Map(heights as [number, number][]);
	const gaps = [...at].filter(([place]) => at.has(place + 12)).map(([place, y]) => Math.abs(y - at.get(place + 12)!));
	expect(gaps.length).toBeGreaterThan(5);
	expect(Math.max(...gaps)).toBeLessThan(1);
});

test('tall waves on two lines never touch', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	await page.getByLabel(/^Height/).fill('0.6');
	const lines = await page.locator('.wtd-sea .word').evaluateAll((all) => {
		const lines = new Map<number, { top: number; bottom: number }>();
		for (const word of all as HTMLElement[]) {
			const line = lines.get(word.offsetTop) ?? { top: Infinity, bottom: -Infinity };
			// Where the letters could reach, wherever the wave is: 0.6 of a letter up or down.
			for (const letter of word.children as HTMLCollectionOf<HTMLElement>) {
				const reach = 0.6 * parseFloat(getComputedStyle(letter).fontSize);
				line.top = Math.min(line.top, letter.offsetTop - reach);
				line.bottom = Math.max(line.bottom, letter.offsetTop + letter.offsetHeight + reach);
			}
			lines.set(word.offsetTop, line);
		}
		return [...lines.values()];
	});
	expect(lines.length).toBeGreaterThan(1);
	for (let i = 1; i < lines.length; i++) expect(lines[i].top).toBeGreaterThanOrEqual(lines[i - 1].bottom - 1);
});

test('inside a link, it moves when you reach it with Tab', async ({ page }) => {
	await open(page);
	const letter = page.locator('.wtd-link .letter').first();
	await expect(letter).toHaveCSS('animation-play-state', 'paused, paused');
	await page.getByLabel(/Time for each wave/).focus();
	await page.keyboard.press('Tab');
	// Safari only reaches links with Tab when a setting is on, so help it along.
	await page.locator('.wtd-link a').focus();
	await expect(letter).toHaveCSS('animation-play-state', 'running');

	// A "skip to content" link focuses a whole area. That shouldn't set off every wave inside it.
	await page.locator('.wtd').evaluate((el) => {
		el.tabIndex = -1;
		el.focus();
	});
	await expect(page.locator('.wtd')).toBeFocused();
	await expect(letter).toHaveCSS('animation-play-state', 'paused, paused');
});

test('with less motion, it never moves', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const wave = await open(page);
	await page.getByRole('button', { name: 'Make waves' }).click();
	await wave.hover();
	expect(await moves(page)).toBe(false);
});

test('copying gives the words once', async ({ page }) => {
	const wave = await open(page);
	const copied = await wave.evaluate((el) => {
		getSelection()!.selectAllChildren(el.parentElement!);
		return getSelection()!.toString().trim();
	});
	expect(copied).toBe('Gone for a paddle');
});

test('it works without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/wavetext');
	await expect(page.locator('.wtd-sea .letter')).toHaveCount(14);
	await expect(page.locator('.wtd-sea .letter').first()).toHaveCSS('animation-play-state', 'paused, paused');
	await context.close();
});

test('on a narrow phone it wraps between words, and stays inside', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await open(page);
	await page.getByLabel('Words').fill('Gone for a long and rather splendid paddle');
	const { spills, broken } = await page.locator('.wtd-sea').evaluate((sea) => {
		const box = sea.getBoundingClientRect();
		const words = [...sea.querySelectorAll<HTMLElement>('.word')];
		return {
			spills: words.filter((word) => word.getBoundingClientRect().left < box.left || word.getBoundingClientRect().right > box.right).length,
			broken: words.filter((word) => new Set([...word.children].map((letter) => (letter as HTMLElement).offsetTop)).size > 1).length
		};
	});
	expect({ spills, broken }).toEqual({ spills: 0, broken: 0 });
});

test('words and letters come in the right order in Hebrew, and English inside it still reads forwards', async ({ page }) => {
	await open(page);
	for (const direction of ['ltr', 'rtl']) {
		await page.evaluate((dir) => (document.documentElement.dir = dir), direction);
		await page.addStyleTag({ content: '.wtd-sea h3 { font-size: 1rem !important; }' }); // So it all fits on one line.
		for (const [text, expected] of [['Mind the step', 'Mindthestep'], ['לב Svelte', 'Svelteבל']]) {
			await page.getByLabel('Words').fill(text);
			const seen = await page.locator('.wtd-sea .letter').evaluateAll((all) =>
				all.map((letter) => ({ x: letter.getBoundingClientRect().left, is: letter.textContent })).sort((a, b) => a.x - b.x).map(({ is }) => is).join('')
			);
			expect(seen, `${text}, on a ${direction} page`).toBe(expected);
		}
	}
});

test('a link keeps its underline, under every letter', async ({ page }) => {
	await open(page);
	await page.locator('.wtd-link a').evaluate((link) => (link.style.textDecoration = 'underline'));
	const lines = await page.locator('.wtd-link .letter').evaluateAll((all) => all.map((letter) => getComputedStyle(letter).textDecorationLine));
	expect(new Set(lines)).toEqual(new Set(['underline']));
});

test('dragging over it selects the words once, and the highlight shows', async ({ page, isMobile }) => {
	test.skip(isMobile, 'This needs a mouse.');
	await open(page);
	await page.locator('.wtd-sea').evaluate((sea) => sea.scrollIntoView({ block: 'center' }));
	const letters = page.locator('.wtd-sea .letter');
	const first = (await letters.first().boundingBox())!;
	const last = (await letters.last().boundingBox())!;
	await page.mouse.move(first.x + 1, first.y + first.height / 2);
	await page.mouse.down();
	await page.mouse.move(last.x + last.width - 1, last.y + last.height / 2, { steps: 5 });
	await page.mouse.up();
	expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe('Gone for a paddle');
	expect(await page.locator('.wtd-sea .letters').evaluate((el) => getComputedStyle(el).userSelect)).not.toBe('none');
});
