import { expect, test, type Page } from '@playwright/test';

const film = (page: Page) => page.locator('.tfe-film ul');
const status = (page: Page) => page.locator('.tfe-film [role="status"]');
const press = (page: Page, name: string) => page.locator('.tfe-film').getByRole('button', { name }).click();

/** Opens the page, and finds the middle of the film. */
async function open(page: Page) {
	await page.goto('/draggallery', { waitUntil: 'networkidle' });
	await film(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await film(page).boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2, bottom: box.y + box.height };
}

/** How far the frame that's marked as in front is from the middle of the film, in pixels. */
const offCentre = (page: Page) =>
	film(page).evaluate((el) => {
		const middle = (node: Element) => node.getBoundingClientRect().left + node.getBoundingClientRect().width / 2;
		return Math.abs(middle(el.querySelector('[aria-current="true"]')!) - middle(el));
	});

/** Waits until it has settled on a frame. */
async function settled(page: Page, words: string) {
	await expect(status(page)).toHaveText(words);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
}

test('the buttons move one frame at a time, and quick presses all count', async ({ page }) => {
	await open(page);
	await press(page, 'Next');
	await press(page, 'Next');
	await press(page, 'Next');
	await settled(page, 'A blue umbrella against a cloudy sky. 4 of 8');
	await press(page, 'Previous');
	await settled(page, 'A big black iron key. 3 of 8');
});

test('the large print always shows the frame under the glass', async ({ page }) => {
	await open(page);
	const print = page.locator('.tfe-film figure');
	await expect(print).toContainText('We had booked the shed');
	await press(page, 'Next');
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
	await expect(print).toContainText('Locked');
	expect(await print.locator('img').getAttribute('src')).toBe(await film(page).locator('img').nth(1).getAttribute('src'));
});

test('nothing jumps up or down when the print changes', async ({ page }) => {
	await open(page);
	const top = () => film(page).evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
	const start = await top();
	for (let i = 0; i < 7; i++) {
		await press(page, 'Next');
		await expect(status(page)).toContainText(`${i + 2} of 8`);
		expect(await top()).toBe(start);
	}
});

test('photos are negatives, except under the glass', async ({ page }) => {
	await open(page);
	/** Is this spot more blue than red? The door's blue, so its negative isn't. */
	const isBlue = async () => {
		const door = (await film(page).locator('li').nth(1).boundingBox())!;
		const clip = { x: Math.round(door.x + door.width / 2 - 14), y: Math.round(door.y + door.height / 2 - 10), width: 6, height: 6 };
		const png = (await page.screenshot({ clip })).toString('base64');
		return page.evaluate(async (src) => {
			const image = new Image();
			image.src = src;
			await image.decode();
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = 6;
			const pen = canvas.getContext('2d')!;
			pen.drawImage(image, 0, 0, 6, 6);
			const { data } = pen.getImageData(0, 0, 6, 6);
			let blue = 0;
			for (let i = 0; i < data.length; i += 4) blue += data[i + 2] - data[i];
			return blue > 0;
		}, `data:image/png;base64,${png}`);
	};
	const { width } = page.viewportSize()!;
	if (width > 700) expect(await isBlue()).toBe(false); // On a phone, the middle of the door is off the screen.
	await press(page, 'Next');
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
	expect(await isBlue()).toBe(true);
	await press(page, 'Previous');
	if (width > 700) await expect.poll(isBlue).toBe(false);
});

test('it stops at both ends', async ({ page }) => {
	await open(page);
	const next = page.locator('.tfe-film').getByRole('button', { name: 'Next' });
	await next.focus();
	for (let i = 0; i < 10; i++) await page.keyboard.press('Enter');
	await settled(page, 'An alarm clock with two bells. 8 of 8');
	await expect(next).toBeFocused();
});

test('the arrow keys scroll it', async ({ page }) => {
	await open(page);
	await film(page).focus();
	await page.keyboard.press('ArrowRight');
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
});

test('a mouse can pull it along, and it settles in the middle', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 90, y, { steps: 10 });
	await page.waitForTimeout(150); // They stop before letting go, so it isn't a flick.
	await page.mouse.up();
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
});

test('letting go below the film lets go of the film', async ({ page }) => {
	const { x, y, bottom } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, bottom + 40, { steps: 5 });
	await page.mouse.up();
	await page.mouse.move(x, y);
	await page.mouse.move(x - 90, y, { steps: 5 });
	await settled(page, 'A thatched stone cottage. 1 of 8');
});

test('press a frame at the side, and it comes to the middle', async ({ page }) => {
	const { y } = await open(page);
	const next = (await film(page).locator('li').nth(1).boundingBox())!;
	await page.mouse.click(next.x + 20, y); // Only its edge shows on a small phone.
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
});

test('with less motion, it goes straight there', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await press(page, 'Next');
	await page.waitForTimeout(100);
	expect(await offCentre(page)).toBeLessThan(2);
});

test('a finger swipes it, and can still scroll the page', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	const swipe = async (dx: number, dy: number) => {
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
		for (let i = 1; i <= 10; i++) {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
			await page.waitForTimeout(16);
		}
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	await swipe(-200, 0);
	await expect(status(page)).not.toHaveText(/ 1 of 8/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
	const before = await page.evaluate(() => scrollY);
	await swipe(0, -150);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
});

/** Presses Next, and waits until it's on its way. */
async function setOff(page: Page) {
	const start = await film(page).evaluate((el) => el.scrollLeft);
	await page.locator('.tfe-film').getByRole('button', { name: 'Next' }).evaluate((el: HTMLElement) => el.click());
	await expect.poll(() => film(page).evaluate((el) => el.scrollLeft), { intervals: [10] }).toBeGreaterThan(start + 5);
}

test('a trackpad can catch it while it’s gliding, and take it further', async ({ page, isMobile }) => {
	test.skip(isMobile, 'There is no trackpad');
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await setOff(page);
	for (let i = 0; i < 6; i++) await page.mouse.wheel(60, 0);
	await expect(status(page)).toHaveText(/ [4-8] of 8/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
});

test('a finger can catch it while it’s gliding, and it doesn’t jump', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	const touch = (type: string, ...at: { x: number; y: number }[]) =>
		cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: at });
	await setOff(page);
	await touch('touchStart', { x, y });
	await page.waitForTimeout(50);
	// Write down every place it goes while they pull it.
	await film(page).evaluate((el) => {
		const places: number[] = ((window as unknown as { places: number[] }).places = [el.scrollLeft]);
		el.addEventListener('scroll', () => places.push(el.scrollLeft));
	});
	for (let i = 1; i <= 10; i++) {
		await touch('touchMove', { x: x - i * 30, y });
		await page.waitForTimeout(16);
	}
	const places = await page.evaluate(() => (window as unknown as { places: number[] }).places);
	await touch('touchEnd');
	expect(places.length).toBeGreaterThan(3);
	for (const [i, place] of places.entries()) if (i) expect(place).toBeGreaterThanOrEqual(places[i - 1] - 1);
	await expect(status(page)).toHaveText(/ [3-8] of 8/);
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
});

test('scrolling the page while it’s gliding doesn’t leave it halfway', async ({ page, browserName, isMobile }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can send real swipes');
	const { x, y } = await open(page);
	const cdp = await page.context().newCDPSession(page);
	await setOff(page);
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
	for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 15 }] });
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await settled(page, 'An old blue door in a pink wall. 2 of 8');

	if (isMobile) return; // There is no trackpad.
	const again = await open(page);
	await page.mouse.move(again.x, again.y);
	await setOff(page);
	await page.mouse.wheel(1, 100);
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
});

test('the arrow keys count while it’s gliding', async ({ page }) => {
	await open(page);
	await film(page).focus();
	await setOff(page);
	await page.keyboard.press('ArrowRight');
	await expect(status(page)).toContainText('3 of 8');
	await expect.poll(() => offCentre(page)).toBeLessThan(2);
	await page.keyboard.press('ArrowLeft');
	await settled(page, 'An old blue door in a pink wall. 2 of 8');
});

test('if the page never hears them let go, it doesn’t stick to the mouse', async ({ page }) => {
	const { x, y } = await open(page);
	await page.mouse.move(x, y);
	await page.mouse.down();
	// As a right-click menu does.
	await page.evaluate(() => document.addEventListener('pointerup', (event) => event.stopPropagation(), { capture: true, once: true }));
	await page.mouse.up();
	await page.mouse.move(x - 150, y, { steps: 5 });
	await page.waitForTimeout(300);
	await settled(page, 'A thatched stone cottage. 1 of 8');
});

test('it looks the same on a site that uses everyday names', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	const look = () => page.locator('.tfe-film').screenshot();
	const before = await look();
	await page.addStyleTag({ content: '.loose, .orange { display: none }' });
	expect((await look()).equals(before)).toBe(true);
});

test('nothing sticks out of a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	const stage = (await page.locator('.cp-demo__shell').boundingBox())!;
	for (const button of await page.locator('.tfe-film button').all()) {
		const box = (await button.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(stage.x);
		expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
	}
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('it’s a row of ordinary photos that scrolls', async ({ page }) => {
		await page.goto('/draggallery');
		await expect(film(page).locator('img')).toHaveCount(8);
		await expect(film(page)).toHaveCSS('overflow-x', 'auto');
		for (const part of ['.tfe-film-buttons', '.tfe-film-glass', '.tfe-film-sheet >> nth=0']) await expect(page.locator(part)).toBeHidden();
	});
});
