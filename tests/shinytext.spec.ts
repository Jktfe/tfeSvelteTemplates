import { expect, test, type Page } from '@playwright/test';

const big = (page: Page) => page.locator('.shiny').first();

test('the streak goes all the way across', async ({ page }) => {
	await page.goto('/shinytext', { waitUntil: 'networkidle' });
	const seen = await big(page).evaluate(async (el) => {
		const places: number[] = [];
		const end = performance.now() + 3200;
		while (performance.now() < end) {
			await new Promise(requestAnimationFrame);
			places.push(parseFloat(getComputedStyle(el, '::after').backgroundPositionX));
		}
		return places;
	});
	expect(Math.max(...seen)).toBeGreaterThan(95);
	expect(Math.min(...seen)).toBeLessThan(5);
});

for (const theme of ['light', 'dark'] as const) {
	test(`the streak can be seen on the words, in ${theme}`, async ({ page }) => {
		await page.goto('/shinytext', { waitUntil: 'networkidle' });
		await page.evaluate((choice) => (document.documentElement.dataset.theme = choice), theme);
		await big(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await page.addStyleTag({ content: '.shiny::after { animation: none !important; background-position: 50% 0 !important; } .shiny i { display: none; }' });
		const photo = (await big(page).screenshot()).toString('base64');
		// The words are black or white, so any strong colour is the streak.
		const colourful = await page.evaluate(async (photo) => {
			const img = new Image();
			img.src = `data:image/png;base64,${photo}`;
			await img.decode();
			const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
			const pen = canvas.getContext('2d')!;
			pen.drawImage(img, 0, 0);
			const { data } = pen.getImageData(0, 0, img.width, img.height);
			let count = 0;
			for (let i = 0; i < data.length; i += 4) if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 100) count++;
			return count / (data.length / 4);
		}, photo);
		expect(colourful).toBeGreaterThan(0.05);
	});
}

test('with less motion, nothing moves', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/shinytext', { waitUntil: 'networkidle' });
	expect(await big(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
	expect(await big(page).evaluate((el) => getComputedStyle(el, '::after').display)).toBe('none');
});

test('the star stays with the last letter when the words wrap', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/shinytext', { waitUntil: 'networkidle' });
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	const gap = await big(page).evaluate((el) => {
		const letters = document.createRange();
		const words = el.firstChild!;
		letters.setStart(words, words.textContent!.length - 1);
		letters.setEnd(words, words.textContent!.length);
		// In WebKit, this can start with an empty box at the end of the line above.
		const last = [...letters.getClientRects()].at(-1)!;
		const star = el.querySelector('i')!.getBoundingClientRect();
		return { across: Math.abs(star.left - last.right), down: Math.abs(star.top - last.top), lines: el.getBoundingClientRect().height / last.height };
	});
	expect(gap.lines).toBeGreaterThan(1.3);
	expect(gap.across).toBeLessThan(2);
	expect(gap.down).toBeLessThan(2);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/shinytext', { waitUntil: 'networkidle' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
