import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/glitchtext', { waitUntil: 'networkidle' });
	const title = page.locator('.glitch').first();
	await title.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return title;
}

/** Watches for a while, and counts the frames in which the halves are apart. */
const movingFrames = (glitch: Locator, ms: number) =>
	glitch.evaluate(
		(el, ms) =>
			new Promise<number>((done) => {
				const top = el.firstElementChild ?? el;
				const end = performance.now() + ms;
				let moving = 0;
				(function look() {
					const { translate } = getComputedStyle(top);
					if (parseFloat(translate)) moving++;
					if (performance.now() < end) requestAnimationFrame(look);
					else done(moving);
				})();
			}),
		ms
	);

test('glitches when it appears, then rests', async ({ page }) => {
	const title = await open(page);
	await page.waitForTimeout(1200);
	expect(await movingFrames(title, 1200)).toBe(0);

	await page.getByRole('button', { name: 'Play again' }).evaluate((el: HTMLElement) => el.click());
	expect(await movingFrames(page.locator('.glitch').first(), 900)).toBeGreaterThan(3);
	await page.waitForTimeout(300);
	expect(await movingFrames(page.locator('.glitch').first(), 1200)).toBe(0);
});

test('starts when you Tab to the button it is in', async ({ page }) => {
	await open(page);
	const button = page.getByRole('button', { name: 'Rewind' });
	await button.scrollIntoViewIfNeeded();
	await page.waitForTimeout(1200);
	await page.getByRole('button', { name: 'Play again' }).focus();
	await page.keyboard.press('Tab');
	await button.focus();
	expect(await movingFrames(button.locator('.glitch'), 1100)).toBeGreaterThan(3);
	await button.blur();
	expect(await movingFrames(button.locator('.glitch'), 1100)).toBe(0);
});

test('starts when you point at the edge of the button it is in', async ({ page, isMobile }) => {
	test.skip(isMobile, 'there is nothing to point with');
	await open(page);
	const button = page.getByRole('button', { name: 'Rewind' });
	await button.scrollIntoViewIfNeeded();
	await page.waitForTimeout(1200);
	await button.hover({ position: { x: 4, y: 4 } });
	expect(await movingFrames(button.locator('.glitch'), 1100)).toBeGreaterThan(3);
});

test('rests between glitches when it loops, and stops off screen', async ({ page }) => {
	const title = await open(page);
	await page.getByLabel('Keep glitching').check();
	await title.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await page.mouse.move(0, 0);
	// Follow the animations' own clock, so a slow machine can't change the answer.
	const slips = await title.evaluate((el) => {
		const animations = el.getAnimations();
		return [1100, 2100, 3100, 4100, 5100].map((time) => {
			for (const animation of animations) {
				animation.pause();
				animation.currentTime = time;
			}
			return parseFloat(getComputedStyle(el.firstElementChild!).translate) || 0;
		});
	});
	expect(slips[0]).not.toBe(0);
	expect(slips.slice(1, 4)).toEqual([0, 0, 0]);
	expect(slips[4]).not.toBe(0);

	await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
	await expect.poll(() => title.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('stays still for people who prefer less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const title = await open(page);
	await page.getByLabel('Keep glitching').check();
	expect(await movingFrames(title, 1200)).toBe(0);
});

test('screen readers get the words once', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'only Chromium lets a test read the full accessibility tree');
	await open(page);
	const { nodes } = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree');
	const spoken = nodes.filter((node) => node.role?.value === 'StaticText' && node.name?.value === 'Rewind');
	expect(spoken).toHaveLength(1);
});

test('long words wrap, both halves match, and the page never gets wider', async ({ page }) => {
	const title = await open(page);
	await page.getByLabel('Strength').fill('0.2');
	for (const words of ['Supercalifragilisticexpialidocious', 'Several  ordinary words that need more than one line']) {
		await page.getByLabel('Your words').fill(words);
		await page.getByLabel('Keep glitching').check();
		const sizes = await title.evaluate((el) => {
			const stage = el.closest<HTMLElement>('.gt-stage')!;
			stage.style.width = '280px';
			const after = getComputedStyle(el, '::after');
			const top = el.firstElementChild!.getBoundingClientRect();
			return { after: [parseFloat(after.width), parseFloat(after.height)], top: [top.width, top.height], fits: el.getBoundingClientRect().width <= stage.clientWidth };
		});
		expect(sizes.fits).toBe(true);
		expect(Math.abs(sizes.after[0] - sizes.top[0])).toBeLessThan(1);
		expect(Math.abs(sizes.after[1] - sizes.top[1])).toBeLessThan(1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
});

test('tapping a button does not leave it glitching', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'needs a touch screen');
	await open(page);
	const button = page.getByRole('button', { name: 'Rewind' });
	await button.scrollIntoViewIfNeeded();
	await button.tap();
	await page.waitForTimeout(1200);
	expect(await movingFrames(button.locator('.glitch'), 1100)).toBe(0);
});

test('can be read without JavaScript', async ({ browser, baseURL }) => {
	const page = await browser.newPage({ javaScriptEnabled: false });
	await page.goto(baseURL + '/glitchtext');
	await expect(page.locator('.glitch .top').first()).toBeVisible();
	await expect(page.locator('.glitch .top').first()).toHaveCSS('clip-path', 'none');
	await page.close();
});

test('changes at most five times a second, so it cannot flash three times', async ({ page }) => {
	const title = await open(page);
	const changes = await title.evaluate((el) => {
		// It may have finished already, so start it again.
		el.classList.remove('on-screen');
		void (el as HTMLElement).offsetWidth;
		el.classList.add('on-screen');
		const [animation] = el.getAnimations();
		animation.pause();
		const looks = Array.from({ length: 200 }, (_, i) => {
			animation.currentTime = i * 5;
			const style = getComputedStyle(el.firstElementChild!);
			return style.translate + style.clipPath + style.textShadow;
		});
		return looks.filter((look, i) => look !== looks.at(i - 1)).length;
	});
	expect(changes).toBeGreaterThan(1);
	expect(changes).toBeLessThanOrEqual(5);
});

/** Watches for a while, and notes when each jump happens. */
const jumps = (glitch: Locator, ms: number) =>
	glitch.evaluate(
		(el, ms) =>
			new Promise<number[]>((done) => {
				const start = performance.now();
				const times: number[] = [];
				let last = getComputedStyle(el.firstElementChild!).clipPath;
				(function look() {
					const now = performance.now() - start;
					const { clipPath } = getComputedStyle(el.firstElementChild!);
					if (clipPath !== last) times.push(now);
					last = clipPath;
					if (now < ms) requestAnimationFrame(look);
					else done(times);
				})();
			}),
		ms
	);

test('glitches five times, then stops, on every visit', async ({ page }) => {
	test.setTimeout(30000);
	await open(page);
	const button = page.getByRole('button', { name: 'Rewind' });
	await button.scrollIntoViewIfNeeded();
	await page.waitForTimeout(1200);
	await page.getByRole('button', { name: 'Play again' }).focus();
	await page.keyboard.press('Tab');
	for (let visit = 0; visit < 2; visit++) {
		await button.focus();
		// Each glitch has five changes: three jumps and two rests.
		expect((await jumps(button.locator('.glitch'), 5200)).length).toBeGreaterThan(20);
		expect(await jumps(button.locator('.glitch'), 1100)).toEqual([]);
		await button.blur();
		await page.waitForTimeout(300);
	}
});

for (const looping of [false, true]) {
	test(`waving the pointer does not make it flash faster, with loop ${looping ? 'on' : 'off'}`, async ({ page, isMobile }) => {
		test.skip(isMobile, 'there is nothing to point with');
		test.setTimeout(40000);
		const title = await open(page);
		if (looping) await page.getByLabel('Keep glitching').check();
		await title.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await page.waitForTimeout(1200);
		const box = (await title.boundingBox())!;
		for (const pause of [30, 120, 250]) {
			const watching = jumps(title, 3200);
			const end = Date.now() + 3000;
			while (Date.now() < end) {
				await page.mouse.move(box.x + 20, box.y + box.height / 2);
				await page.waitForTimeout(pause);
				await page.mouse.move(box.x + 20, box.y - 40);
				await page.waitForTimeout(pause);
			}
			const times = await watching;
			// 950ms, not 1000, because the sixth change is due exactly one second after the first.
			const busiest = Math.max(0, ...times.map((from) => times.filter((time) => time >= from && time < from + 950).length));
			expect(busiest, `pausing for ${pause}ms`).toBeLessThanOrEqual(5);
		}
	});
}

for (const moment of [100, 1150, 1400]) {
	test(`turning loop on after ${moment}ms does not make it flash faster, and turning it off stops it`, async ({ page }) => {
		await open(page);
		const loop = page.getByLabel('Keep glitching');
		const click = (el: HTMLElement) => el.click();
		await page.getByRole('button', { name: 'Play again' }).evaluate(click);
		const title = page.locator('.glitch').first();
		const watching = jumps(title, 5800);
		await page.waitForTimeout(moment);
		await loop.evaluate(click);
		const times = await watching;
		// It glitches again. That's five changes, but a busy computer can miss a few, as some are only 80ms apart.
		expect(times.filter((time) => time > moment + 900).length).toBeGreaterThan(1);
		const busiest = Math.max(...times.map((from) => times.filter((time) => time >= from && time < from + 950).length));
		expect(busiest).toBeLessThanOrEqual(5);

		await loop.evaluate(click);
		await page.waitForTimeout(100);
		expect(await jumps(title, 1200)).toEqual([]);
	});
}
