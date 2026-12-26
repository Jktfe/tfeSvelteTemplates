import { expect, test } from '@playwright/test';

test('the demo hangs eight photographs in columns wide enough to see', async ({ page }) => {
	await page.goto('/masonrygrid', { waitUntil: 'networkidle' });
	const pictures = page.locator('.masonry-grid img');
	await expect(pictures).toHaveCount(8);
	for (const picture of await pictures.all()) {
		await picture.scrollIntoViewIfNeeded();
		await expect(picture).toHaveJSProperty('complete', true);
		const box = (await picture.boundingBox())!;
		expect(box.width).toBeGreaterThan(100);
		// The caption lies over the foot of its picture, not underneath it.
		const caption = (await picture.locator('xpath=../figcaption').boundingBox())!;
		expect(Math.abs(caption.y + caption.height - (box.y + box.height))).toBeLessThan(2);
	}
});

test('with less motion, hovering does not make a picture jump bigger', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/masonrygrid', { waitUntil: 'networkidle' });
	const figure = page.locator('.masonry-grid figure').first();
	await figure.hover();
	await expect(figure.locator('img')).toHaveCSS('scale', 'none');
});

test('captions fit their pictures at 320px with doubled text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/masonrygrid', { waitUntil: 'networkidle' });
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	const cut = await page.locator('.masonry-grid figure').evaluateAll((figures) =>
		figures.flatMap((figure) => {
			const caption = figure.querySelector('figcaption')!;
			const tooTall = caption.getBoundingClientRect().top < figure.getBoundingClientRect().top - 1;
			const tooWide = caption.scrollWidth > caption.clientWidth + 1;
			return tooTall || tooWide ? [caption.textContent] : [];
		})
	);
	expect(cut).toEqual([]);
	// One wide column, so large words are not chopped into pieces.
	expect((await page.locator('.masonry-grid figure').first().boundingBox())!.width).toBeGreaterThan(200);
});

test('captions can be read over even a white picture', async ({ page }) => {
	await page.goto('/masonrygrid', { waitUntil: 'networkidle' });
	const caption = page.locator('.masonry-grid figcaption').first();
	await caption.evaluate((el) => {
		el.scrollIntoView({ block: 'center', behavior: 'instant' });
		el.parentElement!.querySelector('img')!.style.visibility = 'hidden';
		el.parentElement!.style.background = 'white';
		el.style.color = 'transparent'; // Leaves only what's behind the words.
	});
	const words = await caption.evaluate((el) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		const { x, y, width, height } = range.getBoundingClientRect();
		return { x, y, width, height };
	});
	const photo = (await page.screenshot({ clip: words })).toString('base64');
	const palest = await page.evaluate(async (photo) => {
		const img = new Image();
		img.src = `data:image/png;base64,${photo}`;
		await img.decode();
		const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
		const context = canvas.getContext('2d')!;
		context.drawImage(img, 0, 0);
		const { data } = context.getImageData(0, 0, img.width, img.height);
		let palest = 0;
		for (let i = 0; i < data.length; i += 4) {
			const [r, g, b] = [data[i], data[i + 1], data[i + 2]].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
			palest = Math.max(palest, 0.2126 * r + 0.7152 * g + 0.0722 * b);
		}
		return palest;
	}, photo);
	// The words are #f4f1ea, whose lightness is 0.88.
	expect((0.88 + 0.05) / (palest + 0.05)).toBeGreaterThan(4.5);
});
