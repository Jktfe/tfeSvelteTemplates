import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { standInForAnalytics } from './analytics';

async function open(page: Page, name: string) {
	await standInForAnalytics(page);
	await page.goto('/lightbox', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name }).first().click();
	await expect(page.locator('.ml-viewer[open]')).toBeVisible();
}

const heading = (page: Page) => page.locator('.ml-viewer[open] h2');

test('the viewer fills the screen and shows the picture that was clicked', async ({ page }) => {
	await open(page, 'Forest path');
	await expect(heading(page)).toHaveText('Forest path');
	const screen = page.viewportSize()!;
	const picture = page.locator('.ml-viewer[open] figure:not([inert]) img');
	await expect(picture).toBeInViewport({ ratio: 1 });
	const box = (await page.locator('.ml-viewer[open]').boundingBox())!;
	expect(Math.round(box.width)).toBeGreaterThanOrEqual(screen.width - 16);
	expect(Math.round(box.height)).toBe(screen.height);
});

test('Tab stays in the viewer, and Esc returns to the last picture seen', async ({ page }) => {
	await open(page, 'City skyline');
	await expect(page.getByRole('button', { name: 'Close viewer' })).toBeFocused();
	for (let i = 0; i < 8; i++) {
		await page.keyboard.press('Tab');
		const behind = await page.evaluate(() => {
			const el = document.activeElement;
			return el !== document.body && !el?.closest('.ml-viewer');
		});
		expect(behind).toBe(false);
	}
	await page.getByRole('button', { name: 'Close viewer' }).focus();
	// City skyline is last, so this goes round to the first.
	await page.keyboard.press('ArrowRight');
	await expect(heading(page)).toHaveText('Mountain vista');
	await expect(page.getByAltText('Mountain peaks').last()).toBeInViewport({ ratio: 1 });
	await page.keyboard.press('Escape');
	await expect(page.locator('.ml-viewer[open]')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Mountain vista' })).toBeFocused();
});

test('swiping to a picture updates the title and counter', async ({ page }) => {
	await open(page, 'Mountain vista');
	await page.locator('.ml-viewer[open] .ml-strip').evaluate((el) => el.scrollTo({ left: el.clientWidth * 2 }));
	await expect(heading(page)).toHaveText('Northern lights');
	await expect(page.locator('.ml-viewer[open] header p')).toHaveText('3 / 5');
	// Turning a phone keeps the same picture.
	const { width, height } = page.viewportSize()!;
	await page.setViewportSize({ width: height, height: width });
	await expect(page.locator('.ml-viewer[open] figure').nth(2).locator('img')).toBeInViewport({ ratio: 1 });
	await expect(heading(page)).toHaveText('Northern lights');
});

test('a click beside the picture closes the viewer', async ({ page }) => {
	await open(page, 'Forest path');
	await page.locator('.ml-viewer[open] figure:not([inert]) img').click();
	await expect(page.locator('.ml-viewer[open]')).toBeVisible();
	const strip = (await page.locator('.ml-viewer[open] .ml-strip').boundingBox())!;
	await page.mouse.click(strip.x + strip.width / 2, strip.y + strip.height - 4);
	await expect(page.locator('.ml-viewer[open]')).toHaveCount(0);
});

test('a video has its own controls', async ({ page }) => {
	await open(page, 'Slow zoom');
	const video = page.locator('.ml-viewer[open] video');
	await expect(video).toBeVisible();
	expect(await video.evaluate((el: HTMLVideoElement) => el.controls)).toBe(true);
	await page.getByRole('button', { name: 'Next item' }).click();
	await expect(heading(page)).toHaveText('Ocean waves');
});

test('large text leaves room for the picture and the buttons', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await open(page, 'Mountain vista');
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const viewer = page.locator('.ml-viewer[open]');
	await viewer.evaluate((el) => {
		const long = 'A very long description that keeps going well past one line. '.repeat(6);
		el.querySelector('h2')!.textContent = long;
		el.querySelector('figcaption')!.textContent = long;
	});

	const picture = (await viewer.locator('figure:not([inert]) img').boundingBox())!;
	expect(picture.width).toBeGreaterThan(200);
	expect(picture.height).toBeGreaterThan(100);
	const close = (await page.getByRole('button', { name: 'Close viewer' }).boundingBox())!;
	const next = (await page.getByRole('button', { name: 'Next item' }).boundingBox())!;
	expect(close.y + close.height).toBeLessThanOrEqual(next.y);
	expect(close.x + close.width).toBeLessThanOrEqual(320);
});

test('the row is left alone in the middle of a swipe', async ({ page }) => {
	await open(page, 'Mountain vista');
	const strip = page.locator('.ml-viewer[open] .ml-strip');
	// Hold the row just past halfway, as a finger would.
	const held = await strip.evaluate((el) => {
		el.style.scrollSnapType = 'none';
		el.scrollLeft = Math.round(el.clientWidth * 0.6);
		return el.scrollLeft;
	});
	await expect(heading(page)).toHaveText('Forest path');
	expect(await strip.evaluate((el) => el.scrollLeft)).toBeCloseTo(held, 0);
});

test('Next slides, and two quick presses move two along', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await open(page, 'Mountain vista');
	await page.waitForTimeout(500); // It has finished growing.
	const next = page.getByRole('button', { name: 'Next item' });
	const places = page.locator('.ml-viewer[open] .ml-strip').evaluate(async (el) => {
		const places: number[] = [];
		const start = performance.now();
		while (performance.now() - start < 1500) {
			await new Promise(requestAnimationFrame);
			places.push(el.scrollLeft / el.clientWidth);
		}
		return places;
	});
	await next.click();
	// A jump has no places in between. A busy computer may only draw one or two.
	expect((await places).filter((place) => place > 0.1 && place < 0.9).length).toBeGreaterThan(0);

	await next.evaluate((button: HTMLElement) => {
		button.click();
		setTimeout(() => button.click(), 60);
	});
	await expect(heading(page)).toHaveText('Red rocks');
	await page.waitForTimeout(800);
	await expect(heading(page)).toHaveText('Red rocks');
	await expect(page.locator('.ml-viewer[open] figure').nth(3).locator('img')).toBeInViewport({ ratio: 1 });
});

test('opening never keeps people waiting', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await standInForAnalytics(page);
	await page.goto('/lightbox', { waitUntil: 'networkidle' });
	const wait = await page.getByRole('button', { name: 'Slow zoom' }).evaluate(async () => {
		// One with a small copy, and one without.
		const waits: number[] = [];
		for (const name of ['Forest path', 'Ocean waves']) {
			const start = performance.now();
			const button = [...document.querySelectorAll<HTMLElement>('.ml-thumbnail')].filter((el) => el.innerText.includes(name)).at(-1)!;
			button.click();
			const shown = () => document.querySelector<HTMLElement>('.ml-viewer[open] figure:not([inert]) img')?.offsetWidth;
			while (!shown() && performance.now() - start < 6000) await new Promise(requestAnimationFrame);
			waits.push(performance.now() - start);
			await new Promise((resolve) => setTimeout(resolve, 600));
			document.querySelector<HTMLElement>('.ml-viewer[open] header button')!.click();
			await new Promise((resolve) => setTimeout(resolve, 600));
		}
		return Math.max(...waits);
	});
	expect(wait).toBeLessThan(2000);
});

test('pictures change without sliding for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page, 'Mountain vista');
	const place = await page.locator('.ml-viewer[open]').evaluate((viewer) => {
		viewer.querySelector<HTMLElement>('.ml-next')!.click();
		const strip = viewer.querySelector('.ml-strip')!;
		return strip.scrollLeft / strip.clientWidth;
	});
	expect(place).toBeCloseTo(1, 1);
});

test('the big picture waits its turn, and the small one stands in for it', async ({ page }) => {
	const asked: string[] = [];
	let send = () => {};
	const held = new Promise<void>((resolve) => (send = resolve));
	await page.route(/lightbox\/(mountain|city)\.webp/, async (route) => {
		asked.push(route.request().url());
		await held;
		await route.continue();
	});
	await open(page, 'Mountain vista');
	const img = page.locator('.ml-viewer[open] figure:not([inert]) img');
	await expect.poll(async () => (await img.boundingBox())!.width).toBeGreaterThan(250);
	await page.waitForTimeout(500); // It has finished growing.
	const before = (await img.boundingBox())!;
	expect(await img.evaluate((el) => el.style.background)).toContain('mountain-small');
	send();
	await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1600);
	const after = (await img.boundingBox())!;
	expect(after.width).toBeCloseTo(before.width, 0);
	expect(after.height).toBeCloseTo(before.height, 0);
	expect(asked.join()).not.toContain('city'); // It's four pictures away.
});

test('on a right-to-left page, the picture still matches its title', async ({ page }) => {
	await standInForAnalytics(page);
	await page.goto('/lightbox', { waitUntil: 'networkidle' });
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	await page.getByRole('button', { name: 'Forest path' }).click();
	const picture = (i: number) => page.locator('.ml-viewer[open] figure').nth(i).locator('img');
	await expect(picture(1)).toBeInViewport({ ratio: 1 });
	await page.getByRole('button', { name: 'Next item' }).click();
	await expect(heading(page)).toHaveText('Northern lights');
	await expect(picture(2)).toBeInViewport({ ratio: 1 });
});

test('selecting the words of a caption doesn’t close the viewer', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Needs a mouse.');
	await open(page, 'Forest path');
	await page.waitForTimeout(500); // It has finished growing.
	const words = (await page.locator('.ml-viewer[open] figure:not([inert]) figcaption').boundingBox())!;
	await page.mouse.move(words.x + words.width / 2, words.y + words.height / 2);
	await page.mouse.down();
	await page.mouse.move(words.x - 12, words.y + words.height / 2, { steps: 5 });
	await page.mouse.up();
	await page.waitForTimeout(500);
	await expect(page.locator('.ml-viewer[open]')).toBeVisible();
});

test('if the browser ignores a slide, the right picture is soon there anyway', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await open(page, 'Mountain vista');
	await page.waitForTimeout(500); // It has finished growing.
	const wait = await page.locator('.ml-viewer[open]').evaluate(async (viewer) => {
		const strip = viewer.querySelector('.ml-strip')!;
		const next = viewer.querySelector<HTMLElement>('.ml-next')!;
		const real = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollLeft')!;
		let asked = 0;
		// Safari does this now and then, when the second press is quick.
		Object.defineProperty(strip, 'scrollLeft', {
			get: () => real.get!.call(strip),
			set: (to) => ++asked !== 2 && real.set!.call(strip, to)
		});
		next.click();
		await new Promise((resolve) => setTimeout(resolve, 60));
		next.click();
		// Wait for it to stop on the wrong picture, and see how long it stays there.
		let last = -1;
		let stopped = performance.now();
		const start = stopped;
		while (strip.scrollLeft < strip.clientWidth * 1.9 && performance.now() - start < 4000) {
			if (strip.scrollLeft !== last) stopped = performance.now();
			last = strip.scrollLeft;
			await new Promise(requestAnimationFrame);
		}
		return performance.now() - stopped;
	});
	expect(wait).toBeLessThan(400);
});

test.describe('with fingers', () => {
	test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium can pretend to have fingers.');

	async function onPhone(browser: import('@playwright/test').Browser, baseURL?: string) {
		const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
		const page = await context.newPage();
		await open(page, 'Forest path');
		await page.waitForTimeout(600);
		return { page, fingers: await context.newCDPSession(page) };
	}
	const swipe = async (page: Page, fingers: CDPSession, xDistance: number, yDistance: number) => {
		await fingers.send('Input.synthesizeScrollGesture', { x: 195, y: 400, xDistance, yDistance, speed: 900, gestureSourceType: 'touch' });
		await page.waitForTimeout(700);
	};
	const view = (page: Page) => page.evaluate(() => ({ left: visualViewport!.offsetLeft, top: visualViewport!.offsetTop }));

	test('a long pull down closes it, and a short one springs back', async ({ browser, baseURL }) => {
		const { page, fingers } = await onPhone(browser, baseURL);
		await swipe(page, fingers, -250, 0);
		await expect(heading(page)).toHaveText('Northern lights');
		await swipe(page, fingers, 0, 60);
		await expect(page.locator('.ml-viewer[open] img').nth(2)).toBeInViewport({ ratio: 1 });
		// Turning the phone doesn't close it either.
		await page.setViewportSize({ width: 844, height: 390 });
		await page.waitForTimeout(400);
		await expect(page.locator('.ml-viewer[open] img').nth(2)).toBeInViewport({ ratio: 1 });
		await page.setViewportSize({ width: 390, height: 844 });
		await page.waitForTimeout(400);
		await expect(heading(page)).toHaveText('Northern lights');
		await swipe(page, fingers, 0, 440);
		await expect(page.locator('.ml-viewer[open]')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Northern lights' })).toBeFocused();
	});

	test('zoomed in, a finger looks round the picture and does nothing else', async ({ browser, baseURL }) => {
		const { page, fingers } = await onPhone(browser, baseURL);
		await fingers.send('Input.synthesizePinchGesture', { x: 195, y: 420, scaleFactor: 2.5, relativeSpeed: 800, gestureSourceType: 'touch' });
		await expect(page.locator('.ml-viewer.zoomed')).toBeVisible();

		const drag = async (dx: number, dy: number) => {
			const [x, y] = [78, 170];
			await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
			for (let i = 1; i <= 12; i++) {
				await fingers.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }] });
				await page.waitForTimeout(16);
			}
			await fingers.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await page.waitForTimeout(400);
		};
		const start = await view(page);
		await drag(0, -60);
		const lower = await view(page);
		expect(lower.top).toBeGreaterThan(start.top + 10);
		await drag(60, 0);
		expect((await view(page)).left).toBeLessThan(start.left - 10);
		// All the way to the top, and then some more.
		for (let i = 0; i < 6; i++) await drag(0, 160);
		await expect(heading(page)).toHaveText('Forest path');
		await expect(page.locator('.ml-viewer[open]')).toBeVisible();
	});
});

test('holding Enter opens it once, or closes it once', async ({ page }) => {
	await standInForAnalytics(page);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/lightbox', { waitUntil: 'networkidle' });
	const viewer = page.locator('.ml-viewer[open]');
	const small = page.getByRole('button', { name: 'Forest path' }).first();
	const hold = async (presses: number) => {
		for (let i = 0; i < presses; i++) {
			await page.keyboard.down('Enter'); // After the first, these count as holding it.
			await page.waitForTimeout(80);
		}
		await page.keyboard.up('Enter');
	};
	// Even and odd, so it can't end up right by luck.
	for (const presses of [6, 7]) {
		await small.focus();
		await hold(presses);
		await expect(viewer).toHaveCount(1);
		await hold(presses);
		await expect(viewer).toHaveCount(0);
		await expect(small).toBeFocused();
	}
});

test('links to MediaLightboxPro, its old name, still lead here', async ({ page }) => {
	await page.goto('/medialightboxpro');
	await expect(page).toHaveURL('/lightbox');
});
