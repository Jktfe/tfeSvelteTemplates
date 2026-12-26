import { expect, test, type Page } from '@playwright/test';

const player = (page: Page, title: string) => page.getByRole('group', { name: title });
const fridge = (page: Page) => player(page, 'Fridge, 3am');
const tap = (page: Page) => player(page, 'Tap (Extended Mix)');
const neighbours = (page: Page) => player(page, 'The Neighbours, Being Considerate');
const sound = (group: ReturnType<typeof player>) =>
	group.locator('audio').evaluate((el: HTMLAudioElement) => ({ paused: el.paused, time: el.currentTime, muted: el.muted }));
const open = (page: Page) => page.goto('/audioplayer', { waitUntil: 'networkidle' });

test('playing one stops the other, and the lock screen shows the one that’s playing', async ({ page }) => {
	await open(page);
	await tap(page).getByRole('button', { name: 'Play' }).click();
	await expect.poll(async () => (await sound(tap(page))).time).toBeGreaterThan(0.1);
	await fridge(page).getByRole('button', { name: 'Play' }).click();
	await expect.poll(async () => (await sound(fridge(page))).time).toBeGreaterThan(0.1);

	expect((await sound(tap(page))).paused).toBe(true);
	await expect(tap(page).getByRole('button', { name: 'Play' })).toBeVisible();
	await expect(fridge(page).getByRole('button', { name: 'Pause' })).toBeVisible();
	expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Fridge, 3am');
});

test('a sound started before our JavaScript arrives carries on, and nothing jumps', async ({ page }) => {
	let arrive = () => {};
	const arrived = new Promise<void>((resolve) => (arrive = resolve));
	await page.route((url) => /\.(js|mjs|ts|svelte)$|\/@|node_modules|\.svelte-kit/.test(url.pathname), async (route) => {
		await arrived;
		await route.continue();
	});
	await page.goto('/audioplayer', { waitUntil: 'commit' });
	const audio = fridge(page).locator('audio');
	await expect(audio).toHaveAttribute('controls');
	const height = (part: string) => fridge(page).locator(part).evaluate((el) => Math.round(el.getBoundingClientRect().height));
	await expect.poll(() => height('.controls')).toBe(56); // The page's styles are in.
	const tall = await height('.top');
	await audio.evaluate((el: HTMLAudioElement) => {
		el.muted = true; // So that the browser lets a script start it.
		return el.play();
	});
	await expect.poll(async () => (await sound(fridge(page))).time).toBeGreaterThan(0.5);
	const before = (await sound(fridge(page))).time;

	arrive();
	await expect(fridge(page).getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 20_000 });
	await expect(audio).not.toHaveAttribute('controls');
	const after = await sound(fridge(page));
	expect(after.paused).toBe(false);
	expect(after.time).toBeGreaterThan(before);
	expect(await height('.controls')).toBe(56);
	expect(await height('.top')).toBe(tall);

	// And it still stops when the next one starts.
	await tap(page).getByRole('button', { name: 'Play' }).click();
	await expect.poll(async () => (await sound(fridge(page))).paused).toBe(true);
});

test('a missing sound says so, and pressing play tries again', async ({ page }) => {
	let asked = 0;
	let found = false;
	await page.route('**/audio/neighbours.mp3', async (route) => {
		asked++;
		if (!found) return route.fulfill({ status: 404, body: 'gone' });
		const response = await route.fetch({ url: route.request().url().replace('neighbours', 'tap') });
		await route.fulfill({ response });
	});
	await open(page);
	expect(asked).toBe(0); // With preload="none", nobody asks until somebody presses play.

	const play = neighbours(page).getByRole('button', { name: 'Play' });
	await play.click();
	await expect(neighbours(page).getByRole('status')).toHaveText('This sound won’t load.');
	await expect(play).toBeVisible(); // And not Pause.

	found = true;
	await play.click();
	await expect.poll(async () => (await sound(neighbours(page))).time).toBeGreaterThan(0.1);
	await expect(neighbours(page).getByRole('status')).toHaveText('');
});

test('a sound that’s swapped for a missing one while it plays can be tried again', async ({ page }) => {
	let asked = 0;
	await page.route('**/audio/neighbours.mp3', (route) => {
		asked++;
		return route.fulfill({ status: 404, body: 'gone' });
	});
	await open(page);
	await tap(page).getByRole('button', { name: 'Play' }).click();
	await expect.poll(async () => (await sound(tap(page))).time).toBeGreaterThan(0.1);
	await tap(page).locator('audio').evaluate((el: HTMLAudioElement) => (el.src = '/audio/neighbours.mp3'));
	await expect(tap(page).getByRole('status')).toHaveText('This sound won’t load.');

	const before = asked;
	await tap(page).getByRole('button', { name: 'Play' }).click();
	await expect.poll(() => asked).toBeGreaterThan(before);
});

test('a slow sound says it’s loading, and pause gives up waiting', async ({ page }) => {
	await page.route('**/audio/neighbours.mp3', () => {}); // Never answers.
	await open(page);
	await neighbours(page).getByRole('button', { name: 'Play' }).click();
	await expect(neighbours(page).getByRole('status')).toHaveText('Loading…');
	await neighbours(page).getByRole('button', { name: 'Pause' }).click();
	await expect(neighbours(page).getByRole('status')).toHaveText('');
	await expect(neighbours(page).getByRole('button', { name: 'Play' })).toBeVisible();
});

test('the arrow keys jump, Home and End work, and the time is spoken', async ({ page }) => {
	await open(page);
	const bar = fridge(page).getByRole('slider', { name: 'Time' });
	const time = async () => (await sound(fridge(page))).time;
	await bar.focus();
	await page.keyboard.press('ArrowRight');
	await expect.poll(time).toBeCloseTo(1.6, 1); // A tenth of 16 seconds.
	await expect(bar).toHaveAttribute('aria-valuetext', '0:01 of 0:16');
	await page.keyboard.press('End');
	await expect.poll(time).toBeGreaterThan(15.9);
	await page.keyboard.press('Home');
	await expect.poll(time).toBe(0);
	await page.keyboard.press('ArrowLeft');
	expect(await time()).toBe(0);
});

test('pressing halfway along the bar goes halfway through', async ({ page }) => {
	await open(page);
	const bar = (await fridge(page).getByRole('slider').boundingBox())!;
	await fridge(page).getByRole('slider').click({ position: { x: bar.width / 2, y: bar.height / 2 } });
	await expect.poll(async () => (await sound(fridge(page))).time).toBeCloseTo(8, 0);
});

test('mute is only for that one', async ({ page }) => {
	await open(page);
	const mute = fridge(page).getByRole('button', { name: 'Mute' });
	await mute.click();
	await expect(mute).toHaveAttribute('aria-pressed', 'true');
	expect((await sound(fridge(page))).muted).toBe(true);
	expect((await sound(tap(page))).muted).toBe(false);
});

test('a radio station has no end, so it has no bar', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(HTMLMediaElement.prototype, 'duration', { get: () => Infinity }));
	await open(page);
	await expect(fridge(page).getByRole('button', { name: 'Play' })).toBeVisible();
	await expect(fridge(page).getByRole('slider')).toHaveCount(0);
	await expect(fridge(page)).not.toContainText(/Infinity|NaN/);
});

test('high contrast still shows how far through it is', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to be in high contrast.');
	await page.emulateMedia({ forcedColors: 'active' });
	await open(page);
	await expect(fridge(page).getByRole('slider')).toHaveCSS('background-image', /linear-gradient/);
	await expect(fridge(page).getByRole('slider')).toHaveCSS('forced-color-adjust', 'none');
});

test('nothing sticks out at 320px, even in a row', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await open(page);
	for (const box of await page.locator('.cp-demo__shell .player').all()) {
		expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
		const { x, width } = (await box.boundingBox())!;
		expect(x + width).toBeLessThanOrEqual(320);
		// And there's enough of the bar to be useful.
		const bar = box.getByRole('slider');
		if (await bar.count()) expect((await bar.boundingBox())!.width).toBeGreaterThan(100);
		// The picture sits beside the title, so four of them aren't a long scroll.
		expect((await box.boundingBox())!.height).toBeLessThan(230);
	}
	const spare = await fridge(page).evaluate((el) => {
		const row = el.parentElement!.insertBefore(document.createElement('div'), el);
		row.style.cssText = 'display: flex; width: 260px';
		row.append('Listen: ', el);
		return row.clientWidth - row.scrollWidth;
	});
	expect(spare).toBe(0);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the browser’s own player is there', async ({ page }) => {
		await page.goto('/audioplayer');
		await expect(fridge(page).locator('audio')).toHaveAttribute('controls');
		await expect(fridge(page).locator('audio')).toBeVisible();
	});
});
