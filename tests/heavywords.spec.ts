import { expect, test, type Page } from '@playwright/test';

const letters = (page: Page, line = '.dish') => page.locator(`${line} .tfe-heavy-letter`);

async function open(page: Page, line = '.dish') {
	await page.goto('/heavywords', { waitUntil: 'networkidle' });
	await page.locator(line).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.waitForTimeout(100);
	await page.evaluate(() => Promise.allSettled(document.getAnimations().map((each) => each.finished)));
}

/** How far each letter has sagged, in ems, and how bold it is, once it's stopped moving. */
async function look(page: Page) {
	await page.waitForTimeout(700);
	return letters(page).evaluateAll((all) =>
		all.map((letter) => {
			const { transform, fontSize, fontWeight } = getComputedStyle(letter);
			return { sag: new DOMMatrix(transform === 'none' ? '' : transform).f / parseFloat(fontSize), bold: Number(fontWeight) };
		})
	);
}

async function middleOf(page: Page, letter: number, line = '.dish') {
	const box = (await letters(page, line).nth(letter).boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('the line sags under the pointer and gets bold, nobody else moves, and it springs back', async ({ page }) => {
	await open(page);
	const places = () => letters(page).evaluateAll((all) => all.map((letter) => [(letter as HTMLElement).offsetLeft, (letter as HTMLElement).offsetTop]));
	const before = await places();
	const { x, y } = await middleOf(page, 4);
	await page.mouse.move(x, y);
	const heavy = await look(page);
	const sags = heavy.map(({ sag }) => sag);
	expect(sags.indexOf(Math.max(...sags))).toBe(4);
	expect(sags[4]).toBeGreaterThan(0.3);
	expect(heavy[4].bold).toBeGreaterThan(680);
	expect(sags[0]).toBeLessThan(sags[2]); // It's a curve, not a step.
	expect(sags[2]).toBeLessThan(sags[4]);
	expect(await places()).toEqual(before);

	await page.mouse.move(2, 2);
	for (const { sag, bold } of await look(page)) {
		expect(sag).toBeCloseTo(0, 2);
		expect(bold).toBe(400);
	}
});

test('a weight rolls along it once, and then it keeps still', async ({ page }) => {
	await page.goto('/heavywords', { waitUntil: 'commit' });
	const lowest = await page.evaluate(async () => {
		const began = new Map<Element, number>(); // When each letter first dipped.
		for (const start = performance.now(); performance.now() - start < 6000 && began.size < 11; ) {
			await new Promise(requestAnimationFrame);
			const line = document.querySelector('.dish');
			line?.scrollIntoView({ block: 'center', behavior: 'instant' });
			for (const letter of line?.querySelectorAll('.tfe-heavy-letter') ?? []) {
				if (!began.has(letter) && parseFloat(getComputedStyle(letter).translate.split(' ')[1] ?? '0') > 5) began.set(letter, performance.now());
			}
		}
		return [...(document.querySelectorAll('.dish .tfe-heavy-letter') ?? [])].map((letter) => began.get(letter) ?? 0);
	});
	expect(lowest).toHaveLength(11);
	expect(Math.min(...lowest)).toBeGreaterThan(0);
	expect(lowest).toEqual([...lowest].sort((a, b) => a - b));

	await page.waitForTimeout(1500);
	const moving = () => page.locator('.dish').evaluate((el) => el.getAnimations({ subtree: true }).length);
	expect(await moving()).toBe(0);
	await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }));
	await page.waitForTimeout(200);
	await page.locator('.dish').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.waitForTimeout(200);
	expect(await moving()).toBe(0);
});

test('pressing drops something on it, again and again, but pressing elsewhere doesn’t', async ({ page }) => {
	await open(page);
	const landings = () => page.locator('.dish').evaluate((el) => el.getAnimations({ subtree: true }).filter((each) => !(each instanceof CSSTransition)).length);
	const { x, y } = await middleOf(page, 4);
	await page.mouse.move(x, y);
	for (let press = 0; press < 2; press++) {
		await page.mouse.down();
		await page.mouse.up();
		expect(await landings()).toBe(11);
		await expect.poll(landings).toBe(0);
	}
	const menu = (await page.locator('.menu').boundingBox())!;
	await page.mouse.click(menu.x + 20, menu.y + 20);
	expect(await landings()).toBe(0);
});

test('it feels a finger, and springs back when that goes or starts to scroll', async ({ page }) => {
	await open(page);
	const { x, y } = await middleOf(page, 4);
	const finger = { pointerType: 'touch', clientX: x, clientY: y, bubbles: true };
	for (const end of ['pointerup', 'pointercancel']) {
		await page.locator('.dish').dispatchEvent('pointerdown', finger);
		expect((await look(page))[4].sag).toBeGreaterThan(0.3);
		await page.locator('.dish').dispatchEvent(end, finger);
		expect((await look(page))[4].sag).toBeCloseTo(0, 2);
	}
});

test('a real swipe that starts on it still scrolls the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to swipe.');
	await open(page);
	const { x, y } = await middleOf(page, 4);
	const before = await page.evaluate(() => scrollY);
	const session = await page.context().newCDPSession(page);
	await session.send('Input.synthesizeScrollGesture', { x, y, yDistance: -200, gestureSourceType: 'touch', speed: 1200 });
	expect((await page.evaluate(() => scrollY)) - before).toBeGreaterThan(100);
	expect((await look(page)).every(({ sag }) => Math.abs(sag) < 0.01)).toBe(true);
});

test('with less motion, letters only get bolder', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const { x, y } = await middleOf(page, 4);
	await page.mouse.move(x, y);
	await page.mouse.down();
	expect(await page.locator('.dish').evaluate((el) => el.getAnimations({ subtree: true }).filter((each) => !(each instanceof CSSTransition)).length)).toBe(0);
	const heavy = await look(page);
	expect(heavy.every(({ sag }) => sag === 0)).toBe(true);
	expect(heavy[4].bold).toBeGreaterThan(680);
});

test('it is read out once, as words, and the keyboard goes straight past', async ({ page }) => {
	await open(page);
	await expect(page.locator('.dish')).toMatchAriaSnapshot('- paragraph: A light lunch');
	expect(await page.locator('.hw').evaluate((el) => el.querySelectorAll('a, button, [tabindex]').length)).toBe(0);
});

test('on a small phone, words stay whole and no line lands on the next', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page, '.promise');
	const words = await page.locator('.promise .tfe-heavy-word').evaluateAll((all) =>
		all.map((word) => new Set([...word.children].map((letter) => (letter as HTMLElement).offsetTop)).size)
	);
	expect(new Set(words)).toEqual(new Set([1]));

	for (const letter of [2, 12, 20, 32]) {
		const { x, y } = await middleOf(page, letter, '.promise');
		await page.mouse.move(x, y);
		await page.waitForTimeout(700);
		const { rows, closest } = await letters(page, '.promise').evaluateAll((all) => {
			const boxes = all.map((el) => {
				const { left, right, top, bottom } = el.getBoundingClientRect();
				return { left, right, top, bottom: bottom - parseFloat(getComputedStyle(el).paddingBottom), row: (el as HTMLElement).offsetTop };
			});
			let closest = Infinity;
			for (const a of boxes) for (const b of boxes) if (b.row > a.row && a.left < b.right && b.left < a.right) closest = Math.min(closest, b.top - a.bottom);
			return { rows: new Set(boxes.map(({ row }) => row)).size, closest };
		});
		expect(rows).toBeGreaterThan(2);
		expect(closest).toBeGreaterThanOrEqual(0);
	}
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('Hebrew reads the right way round, and English does on a right-to-left page', async ({ page }) => {
	await open(page);
	const lefts = () => letters(page).evaluateAll((all) => all.map((letter) => letter.getBoundingClientRect().left));
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const english = await lefts();
	expect(english).toEqual([...english].sort((a, b) => a - b));
	await page.locator('.dish').evaluate((el) => {
		document.documentElement.dir = 'ltr';
		el.querySelector('.tfe-heavy-spoken')!.textContent = 'א בגדהו זחטיכ';
		el.querySelectorAll('.tfe-heavy-letter').forEach((letter, i) => (letter.textContent = 'אבגדהוזחטיכ'[i]));
	});
	const hebrew = await lefts();
	expect(hebrew).toEqual([...hebrew].sort((a, b) => b - a));
});

test("a link's underline reaches every letter", async ({ page }) => {
	await open(page);
	const lines = await page.locator('.dish').evaluate((el) => {
		const link = document.createElement('a');
		link.style.textDecoration = 'underline';
		link.append(el.firstElementChild!);
		el.append(link);
		return [...el.querySelectorAll('.tfe-heavy-letter')].map((letter) => getComputedStyle(letter).textDecorationLine);
	});
	expect(new Set(lines)).toEqual(new Set(['underline']));
});
