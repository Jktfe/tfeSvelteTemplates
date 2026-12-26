import { expect, test, type Locator, type Page } from '@playwright/test';

/*
 * A finger moves a slider as soon as it lands. If it turns out to be scrolling the page, the
 * browser sends `pointercancel`, and the slider has to go back to where it was. Otherwise,
 * scrolling past a form changes people's answers.
 */
const value = (slider: Locator) => slider.evaluate((el) => (el as HTMLInputElement).value ?? el.getAttribute('aria-valuenow'));

/** Swipes up, starting on the slider, and gives how far the page scrolled. */
async function swipe(page: Page, slider: Locator, across: number) {
	await slider.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await slider.boundingBox())!;
	const before = await page.evaluate(() => scrollY);
	const session = await page.context().newCDPSession(page);
	await session.send('Input.synthesizeScrollGesture', {
		x: Math.round(box.x + box.width * across),
		y: Math.round(box.y + box.height / 2),
		yDistance: -200,
		gestureSourceType: 'touch'
	});
	return (await page.evaluate(() => scrollY)) - before;
}

const sliders: [string, string, string][] = [
	['Slider', '/slider', '.slider input'],
	['AudioPlayer, the time', '/audioplayer', '.player input'],
	['WaveformSeekBar', '/waveformseekbar', '.waveform-seek input'],
	['RangeField', '/forms', '.range-input'],
	['ColorPicker, the hue', '/colorpicker', '.cp-hue'],
	['DataGridFilters, the lowest', '/datagrid', '.data-filters label:nth-of-type(1) [type=range]'],
	['DataGridFilters, the highest', '/datagrid', '.data-filters label:nth-of-type(2) [type=range]']
];

for (const [name, route, selector] of sliders) {
	test(`${name}: scrolling past leaves it alone`, async ({ page, browserName }) => {
		await page.goto(route, { waitUntil: 'networkidle' });
		const slider = page.locator(selector).first();
		// The filters start closed on a phone.
		if (route === '/datagrid') await page.locator('.data-filters details').evaluate((el: HTMLDetailsElement) => (el.open = true));
		const before = await value(slider);

		if (browserName === 'chromium') {
			for (const across of [0.15, 0.85]) expect(await swipe(page, slider, across)).toBeGreaterThan(100);
		} else {
			// Only Chromium can make a real swipe, so send what the browser would.
			await slider.evaluate((el: HTMLInputElement) => {
				el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
				el.value = el.value === el.max ? el.min : el.max;
				el.dispatchEvent(new Event('input', { bubbles: true }));
			});
			await expect.poll(() => value(slider)).not.toBe(before);
			await slider.dispatchEvent('pointercancel');
		}
		await expect.poll(() => value(slider)).toBe(before);
	});
}

test('RangeSlider: the page scrolls, and both ends stay where they are', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const line = page.locator('.range-slider .line').first();
	const ends = () => Promise.all([0, 1].map((i) => value(line.getByRole('slider').nth(i))));
	const before = await ends();
	// Near each end, and then on the lower handle.
	for (const across of [0.05, 0.95, 0.4]) {
		expect(await swipe(page, line, across)).toBeGreaterThan(100);
		await expect.poll(ends).toEqual(before);
	}
});

test('RangeSlider: dragging a handle sideways with a finger still works', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const line = page.locator('.range-slider .line').first();
	const handle = line.getByRole('slider').first();
	await line.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const before = Number(await value(handle));
	const box = (await line.boundingBox())!;
	const [x, y] = [box.x + 12 + (box.width - 24) * (before / 100), box.y + box.height / 2];
	const session = await page.context().newCDPSession(page);
	await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
	for (const step of [15, 30, 45, 60]) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step, y }] });
	await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	expect(Number(await value(handle))).toBeLessThan(before - 5);
});

test('RangeSlider: a finger can pull two joined handles apart, either way', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const line = page.locator('.range-slider .line').first();
	const [low, high] = await line.getByRole('slider').all();
	await line.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await line.boundingBox())!;
	const session = await page.context().newCDPSession(page);
	const touch = (type: string, x?: number) =>
		session.send('Input.dispatchTouchEvent', {
			type: type as 'touchStart',
			touchPoints: x === undefined ? [] : [{ x, y: box.y + box.height / 2 }]
		});
	for (const nudge of [-8, 8]) {
		for (const way of [-1, 1]) {
			await high.fill('100');
			await low.fill('50');
			await high.fill('50');
			const x = box.x + box.width / 2 + nudge;
			await touch('touchStart', x);
			for (const step of [15, 30, 45, 60]) await touch('touchMove', x + step * way);
			await touch('touchEnd');
			const [a, b] = [Number(await value(low)), Number(await value(high))];
			expect(way < 0 ? b : a).toBe(50);
			expect(way < 0 ? 50 - a : b - 50).toBeGreaterThan(5);
		}
	}
});

test('RangeSlider: scrolling past two joined handles leaves both alone', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	await page.goto('/rangeslider', { waitUntil: 'networkidle' });
	const line = page.locator('.range-slider .line').first();
	const [low, high] = await line.getByRole('slider').all();
	await high.fill('50');
	await low.fill('50');
	expect(await swipe(page, line, 0.52)).toBeGreaterThan(100);
	await expect.poll(async () => [await value(low), await value(high)]).toEqual(['50', '50']);
	// Nothing is left over: a press elsewhere still moves just one of them.
	await low.press('Home');
	expect([await value(low), await value(high)]).toEqual(['0', '50']);
});

test('ColorPicker: scrolling past the square leaves the colour alone', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can make a real swipe.');
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	const chosen = () => page.locator('.cp-demo-state code').textContent();
	const before = await chosen();
	for (const across of [0.15, 0.85]) expect(await swipe(page, page.locator('.cp-square'), across)).toBeGreaterThan(100);
	await expect.poll(chosen).toBe(before);
});
