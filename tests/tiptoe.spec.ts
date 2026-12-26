import { expect, test, type Page } from '@playwright/test';

/** How many times its own height each letter is, once it's stopped moving. */
async function heights(page: Page, line = '.crowd') {
	await page.waitForTimeout(350);
	return page.locator(`${line} .letter`).evaluateAll((letters) => letters.map((letter) => letter.getBoundingClientRect().height / (letter as HTMLElement).offsetHeight));
}

async function open(page: Page, waitForWave = true) {
	await page.goto('/tiptoe', { waitUntil: 'networkidle' });
	await page.locator('.crowd').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	if (!waitForWave) return;
	await page.waitForTimeout(100);
	await page.locator('.crowd').evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((each) => each.finished)));
}

/** Points at the middle of a letter, counting from 0. */
async function pointAt(page: Page, letter: number) {
	const box = (await page.locator('.crowd .letter').nth(letter).boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

test('letters look round when they arrive, before anyone points', async ({ page }) => {
	await open(page, false);
	const seen = await page.evaluate(async () => {
		const letters = [...document.querySelectorAll<HTMLElement>('.crowd .letter')];
		let tallest = 1;
		for (const start = performance.now(); performance.now() - start < 1500; ) {
			await new Promise(requestAnimationFrame);
			tallest = Math.max(tallest, ...letters.map((letter) => letter.getBoundingClientRect().height / letter.offsetHeight));
		}
		return tallest;
	});
	expect(seen).toBeGreaterThan(1.8);
});

test('the nearest letter is the tallest, and nothing else moves', async ({ page }) => {
	await open(page);
	const places = () => page.locator('.crowd .letter').evaluateAll((letters) => letters.map((letter) => (letter as HTMLElement).offsetLeft));
	const before = await places();
	await pointAt(page, 2);
	const tall = await heights(page);
	expect(tall.indexOf(Math.max(...tall))).toBe(2);
	expect(tall[2]).toBeGreaterThan(1.8);
	expect(tall.at(-1)).toBeLessThan(tall[2]);
	expect(await places()).toEqual(before);

	await page.mouse.move(2, 2);
	for (const height of await heights(page)) expect(height).toBeCloseTo(1, 1);
});

test('pressing a letter sends a wave out from it, again and again', async ({ page }) => {
	await open(page);
	const { x, y } = await page.locator('.crowd .letter').nth(5).evaluate((el) => {
		const { left, top, width, height } = el.getBoundingClientRect();
		return { x: left + width / 2, y: top + height / 2 };
	});
	await page.mouse.move(x, y);
	for (let press = 0; press < 2; press++) {
		await page.mouse.down();
		await page.mouse.up();
		await page.mouse.move(x + 1 + press, y); // A hand is never quite still, and that mustn't stop the wave.
		const waits = await page.locator('.crowd .letter').evaluateAll((letters) =>
			letters.map((letter) => letter.getAnimations().find((each) => (each as CSSAnimation).animationName)?.effect?.getTiming().delay)
		);
		expect(waits.map((wait) => Math.round(Number(wait) / 50))).toEqual([5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5]);
		await page.waitForTimeout(1200); // Let it finish before pressing again.
	}
});

test('letters look at a finger, and stop when it goes', async ({ page }) => {
	await open(page);
	const box = (await page.locator('.crowd .letter').nth(2).boundingBox())!;
	const finger = { pointerType: 'touch', clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, bubbles: true };
	await page.locator('.crowd').dispatchEvent('pointerdown', finger);
	expect(Math.max(...(await heights(page)))).toBeGreaterThan(1.8);
	await page.locator('.crowd').dispatchEvent('pointerup', finger);
	expect(Math.max(...(await heights(page)))).toBeCloseTo(1, 1);
});

test('with less motion, letters only change colour', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const letter = page.locator('.crowd .letter').nth(2);
	const before = await letter.evaluate((el) => getComputedStyle(el).color);
	await pointAt(page, 2);
	expect(Math.max(...(await heights(page)))).toBeCloseTo(1, 1); // Not exactly 1: offsetHeight is in whole pixels.
	expect(await letter.evaluate((el) => getComputedStyle(el).color)).not.toBe(before);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the hidden words add no empty space when it is inside a scrolling box', async ({ page }) => {
	await open(page);
	const extra = await page.evaluate(() => {
		const box = document.createElement('div');
		box.style.cssText = 'height: 200px; overflow: auto';
		const tall = document.createElement('div');
		tall.style.height = '5000px';
		document.body.append(box);
		const before = document.documentElement.scrollHeight;
		box.append(tall, document.querySelector('.crowd > span')!);
		return document.documentElement.scrollHeight - before;
	});
	expect(extra).toBeLessThanOrEqual(0);
});

test('words read the right way round on a right-to-left page', async ({ page }) => {
	await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const lefts = await page.locator('.crowd .letter').evaluateAll((letters) => letters.map((letter) => letter.getBoundingClientRect().left));
	expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
});

test('Hebrew reads the right way round on any page', async ({ page }) => {
	await open(page);
	// Swap in Hebrew letters: the word order on screen should run from right to left.
	const lefts = await page.locator('.crowd').evaluate((el) => {
		el.querySelector('.spoken')!.textContent = 'אבג דהוזחט';
		const letters = [...el.querySelectorAll<HTMLElement>('.letter')];
		letters.forEach((letter, i) => (letter.textContent = 'אבגדהוזחטיכ'[i]));
		return letters.map((letter) => letter.getBoundingClientRect().left);
	});
	expect(lefts).toEqual([...lefts].sort((a, b) => b - a));
});

test("a link's underline reaches every letter", async ({ page }) => {
	await open(page);
	const lines = await page.locator('.crowd').evaluate((el) => {
		const link = document.createElement('a');
		link.style.textDecoration = 'underline';
		link.append(el.firstElementChild!);
		el.append(link);
		return [...el.querySelectorAll('.letter')].map((letter) => getComputedStyle(letter).textDecorationLine);
	});
	expect(new Set(lines)).toEqual(new Set(['underline']));
});

test('links to VariableProximity, its old name, still lead here', async ({ page }) => {
	await page.goto('/variableproximity');
	await expect(page).toHaveURL('/tiptoe');
});
