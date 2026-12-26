import { expect, test, type Page } from '@playwright/test';

const tiles = (page: Page) => page.locator('.bento-item:has(img)');

async function open(page: Page, theme: 'light' | 'dark') {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.addInitScript((choice) => localStorage.setItem('theme', choice), theme);
	await page.goto('/bentogrid', { waitUntil: 'networkidle' });
	await page.evaluate((choice) => (document.documentElement.dataset.theme = choice), theme);
}

for (const theme of ['light', 'dark'] as const) {
	test(`words can be read over even a white picture, in ${theme}`, async ({ page }) => {
		await open(page, theme);
		const tile = tiles(page).nth(1);
		// Pictures out of sight don't load, and the page's own header mustn't cover the words.
		await tile.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		// The hardest picture there is, with plenty of words.
		await tile.evaluate(async (el) => {
			const img = el.querySelector('img')!;
			img.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'><rect width='9' height='9' fill='white'/></svg>";
			await new Promise((loaded) => (img.onload = loaded));
			const words = document.createElement('p');
			words.className = el.querySelector('h3')!.className.replace('title', 'description');
			words.textContent = 'A longer description, which wraps on to several lines so that the words climb up the picture. '.repeat(2);
			el.querySelector('h3')!.after(words);
		});

		for (const words of await tile.locator('h3, p').all()) {
			const color = await words.evaluate((el) => {
				const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g)!.map(Number);
				(el as HTMLElement).style.color = 'transparent'; // Leaves only what's behind the words.
				return [r, g, b];
			});
			const photo = (await words.screenshot()).toString('base64');
			const contrast = await page.evaluate(
				async ([photo, color]) => {
					const img = new Image();
					img.src = `data:image/png;base64,${photo}`;
					await img.decode();
					const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
					const context = canvas.getContext('2d')!;
					context.drawImage(img, 0, 0);
					const { data } = context.getImageData(0, 0, img.width, img.height);
					const light = (rgb: ArrayLike<number>) => {
						const [r, g, b] = Array.from(rgb, (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
						return 0.2126 * r + 0.7152 * g + 0.0722 * b;
					};
					const ink = light(color as number[]);
					let worst = 21;
					for (let i = 0; i < data.length; i += 4) {
						const paper = light(data.subarray(i, i + 3));
						worst = Math.min(worst, (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05));
					}
					return worst;
				},
				[photo, color] as const
			);
			expect(contrast).toBeGreaterThan(4.5);
		}
	});
}

test('pictures are shown at full strength, and only darkened behind the words', async ({ page }) => {
	await open(page, 'light');
	for (const tile of await tiles(page).all()) {
		await expect(tile.locator('img')).toHaveCSS('opacity', '1');
		const above = await tile.evaluate((el) => {
			const fade = el.querySelector('.bento-content')!;
			return fade.firstElementChild!.getBoundingClientRect().top - fade.getBoundingClientRect().top;
		});
		expect(above).toBeLessThanOrEqual(48); // The fade starts 3rem above the words, however few there are.
	}
});

test('a tile with a link behaves like any other link', async ({ page, browserName }) => {
	await open(page, 'light');
	const tile = page.getByRole('link', { name: 'Ankles only', exact: true });
	await page.evaluate(() => ((window as unknown as { stillHere: boolean }).stillHere = true)); // A full reload would lose this.
	await tile.focus();

	const before = await page.evaluate(() => window.scrollY);
	await page.keyboard.press('Space');
	if (browserName === 'chromium') await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
	await page.waitForTimeout(300);
	await expect(page).toHaveURL(/\/bentogrid$/);

	await tile.focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/wavetext$/);
	expect(await page.evaluate(() => (window as unknown as { stillHere?: boolean }).stillHere)).toBe(true);
});

test('long words wrap inside their tile, even with large text on a small phone', async ({ page }) => {
	await open(page, 'light');
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	await page.setViewportSize({ width: 320, height: 640 });
	const cutOff = await page.locator('.bento-item').evaluateAll((all) =>
		all.flatMap((tile) => {
			const title = tile.querySelector('h3')!;
			title.textContent = 'Internationalisation';
			const words = document.createRange();
			words.selectNodeContents(title);
			return words.getBoundingClientRect().right > tile.getBoundingClientRect().right ? [tile.className] : [];
		})
	);
	expect(cutOff).toEqual([]);
});
