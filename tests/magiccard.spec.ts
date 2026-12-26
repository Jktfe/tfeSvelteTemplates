import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/magiccard', { waitUntil: 'networkidle' });
	const cards = page.locator('.magic-card');
	await cards.first().evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return cards;
}

/** Where a card draws its light, once it has stopped sliding. */
const light = (card: Locator) =>
	card.evaluate((el) => {
		for (const move of el.getAnimations()) move.finish();
		const style = getComputedStyle(el);
		return [style.getPropertyValue('--x'), style.getPropertyValue('--y')];
	});

const RESTING = ['80%', '0%'];

test('cards next to each other light up as if by one lamp', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 900 });
	const cards = await open(page);
	const [a, b] = [(await cards.nth(0).boundingBox())!, (await cards.nth(1).boundingBox())!];
	expect(a.y).toBe(b.y);
	const [x, y] = [a.x + a.width - 20, a.y + 50];
	await page.mouse.move(x, y);
	for (const [card, box] of [[cards.nth(0), a], [cards.nth(1), b]] as const) {
		await expect.poll(async () => (await light(card)).map((at) => Math.round(parseFloat(at)))).toEqual([Math.round(x - box.x), Math.round(y - box.y)]);
	}
});

test('every card in a group follows the light, even the ones it cannot reach', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 900 });
	const cards = await open(page);
	const box = (await cards.first().boundingBox())!;
	await page.mouse.move(box.x + 20, box.y + 20);
	const last = page.locator('.museum .magic-card').last();
	const far = (await last.boundingBox())!;
	// If it rested instead, there would be a dark ring round the light, and then bright cards again.
	await expect.poll(async () => (await light(last)).map((at) => Math.round(parseFloat(at)))).toEqual([box.x + 20 - far.x, box.y + 20 - far.y].map(Math.round));
});

test('when the pointer goes somewhere else, the light rests again', async ({ page }) => {
	const cards = await open(page);
	const box = (await cards.first().boundingBox())!;
	await page.mouse.move(box.x + 20, box.y + 20);
	await expect.poll(() => light(cards.first())).not.toEqual(RESTING);
	await cards.last().evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
	await page.mouse.move(box.x + 25, page.viewportSize()!.height - 5);
	await expect.poll(() => light(cards.first())).toEqual(RESTING);
});

test('the light goes to whatever has keyboard focus', async ({ page }) => {
	await open(page);
	const button = page.getByRole('button', { name: 'Book Bed', exact: true });
	const card = page.locator('.magic-card', { has: button });
	await button.focus(); // Not with Tab itself, because Safari skips buttons unless you change a setting.
	await expect(button).toBeFocused();
	const want = await button.evaluate((el) => {
		const [own, outer] = [el.getBoundingClientRect(), el.closest('.magic-card')!.getBoundingClientRect()];
		return [own.left + own.width / 2 - outer.left, own.top + own.height / 2 - outer.top].map(Math.round);
	});
	await expect.poll(async () => (await light(card)).map((at) => Math.round(parseFloat(at)))).toEqual(want);
});

test('the light passes once when a card comes into view, then rests', async ({ page }) => {
	const cards = await open(page);
	await expect(cards.first()).toHaveClass(/arriving/);
	await expect(cards.first()).toHaveCSS('animation-iteration-count', '1');
	expect(await light(cards.first())).toEqual(RESTING);
});

test('the light only passes once, even after the pointer has come and gone', async ({ page }) => {
	const cards = await open(page);
	const card = cards.first();
	await card.evaluate((el) => {
		el.dataset.passes = '0';
		el.addEventListener('animationstart', () => (el.dataset.passes = '1'));
	});
	const box = (await card.boundingBox())!;
	await page.mouse.move(box.x + 20, box.y + 20);
	await expect.poll(() => light(card)).not.toEqual(RESTING);
	await card.evaluate((el) => (el.dataset.passes = '0'));
	await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove', { clientX: 9999, clientY: 9999 })));
	await expect.poll(() => light(card)).toEqual(RESTING);
	await page.waitForTimeout(200);
	await expect(card).toHaveAttribute('data-passes', '0');
});

test('with less motion, the light follows but nothing slides', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const cards = await open(page);
	const moving = () => cards.first().evaluate((el) => el.getAnimations().length);
	expect(await moving()).toBe(0);
	const box = (await cards.first().boundingBox())!;
	await page.mouse.move(box.x + 30, box.y + 30);
	await expect.poll(() => light(cards.first())).not.toEqual(RESTING);
	expect(await moving()).toBe(0);
});

test('you can really see the light, in both themes', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	for (const theme of ['light', 'dark']) {
		const layers = await page.locator('.magic-card').last().evaluate((el, theme) => {
			document.documentElement.dataset.theme = theme;
			return getComputedStyle(el).backgroundImage;
		}, theme);
		expect(layers).toContain('/ 0.3'); // The soft glow, over the card.
		expect(layers).toContain('rgb(63, 143, 106)'); // The bright edge.
	}
});

test('it fits a small phone with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const cards = await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect(await cards.evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)).toBe(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('links to SpecularSurface, which this replaced, still lead somewhere', async ({ page }) => {
	await page.goto('/specularsurface');
	await expect(page).toHaveURL('/magiccard');
});

test('the museum hangs photographs, and the lamp really lights them', async ({ page, isMobile }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 1100, height: 900 });
	await open(page);
	const museum = page.locator('.museum');
	expect(await museum.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
	const photos = museum.locator('.magic-card img');
	await expect(photos).toHaveCount(6);
	for (const photo of await photos.all()) await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	test.skip(isMobile, 'There is no lamp to move without a pointer, so nothing is dimmed.');

	const brightness = async () => {
		const png = await photos.first().screenshot({ scale: 'css' });
		return page.evaluate(async (src) => {
			const image = new Image();
			image.src = src;
			await image.decode();
			const ctx = document.createElement('canvas').getContext('2d')!;
			ctx.drawImage(image, 0, 0, 20, 20);
			const { data } = ctx.getImageData(0, 0, 20, 20);
			return data.reduce((sum, value, i) => (i % 4 === 3 ? sum : sum + value), 0);
		}, 'data:image/png;base64,' + png.toString('base64'));
	};
	const lampOn = async (i: number) => {
		const box = (await photos.nth(i).boundingBox())!;
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	};
	await lampOn(2); // The far end of the row, so the first picture is in the dark.
	await page.waitForTimeout(100);
	const dim = await brightness();
	await lampOn(0);
	await expect.poll(brightness).toBeGreaterThan(dim * 1.4);
});
