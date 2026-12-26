import { expect, test } from '@playwright/test';

test('no word overlaps another, and all of them fit', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/wordcloud');
	await page.evaluate(() => document.fonts.ready);
	const problems = await page.evaluate(() =>
		[...document.querySelectorAll('.wordcloud')].flatMap((cloud) => {
			const frame = cloud.getBoundingClientRect();
			const words = [...cloud.querySelectorAll('.wordcloud__word')].map((el) => ({ text: el.textContent, box: el.getBoundingClientRect() }));
			return words.flatMap(({ text, box }, i) => [
				...(box.left < frame.left - 1 || box.right > frame.right + 1 ? [`${text} sticks out`] : []),
				...words.slice(i + 1)
					.filter((b) => box.left < b.box.right - 1 && b.box.left < box.right - 1 && box.top < b.box.bottom - 1 && b.box.top < box.bottom - 1)
					.map((b) => `${text} overlaps ${b.text}`)
			]);
		}));
	expect(problems).toEqual([]);
	expect(await page.locator('.wordcloud__word').count()).toBeGreaterThan(40);
});

test('words can be reached and pressed from the keyboard', async ({ page }) => {
	await page.goto('/wordcloud');
	const happy = page.getByRole('button', { name: 'happy' });
	await expect(async () => {
		await happy.focus();
		await page.keyboard.press('Enter');
		await expect(page.getByText("You're feeling happy.")).toBeVisible({ timeout: 500 });
	}).toPass();
});

for (const [text, background] of [['#444', '#f4f4f4'], ['#e5e5e5', '#202124']]) {
	test(`the built-in colours can be read when the page's text is ${text}`, async ({ page }) => {
		await page.goto('/wordcloud');
		const lowest = await page.locator('.wordcloud').first().evaluate((cloud, { text, background }) => {
			cloud.style.color = text;
			const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
			const brightness = (colour: string) => {
				canvas.fillStyle = colour;
				canvas.fillRect(0, 0, 1, 1);
				const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => {
					const share = v / 255;
					return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
				});
				return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
			};
			const page = brightness(background);
			return Math.min(...[...cloud.querySelectorAll('li')].map((word) => {
				const ink = brightness(getComputedStyle(word).color);
				return Math.max(ink, page) / Math.min(ink, page);
			}));
		}, { text, background });
		expect(lowest).toBeGreaterThanOrEqual(4.5);
	});
}
