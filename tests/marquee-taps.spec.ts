import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ hasTouch: true });

const marquees = [
	{ name: 'Marquee', route: '/marquee', link: false, inside: '.studio .tfe-marquee-window' },
	{ name: 'A draggable Marquee', route: '/marquee', link: false, inside: '.film .tfe-marquee-window' },
	{ name: 'PathMarquee', route: '/pathmarquee', link: true, inside: 'main .window' }
];

async function open(page: Page, route: string, link: boolean, inside: string) {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto(route, { waitUntil: 'networkidle' });
	// Links shouldn't take us to another page in the middle of a test.
	await page.evaluate(() => addEventListener('click', (event) => event.preventDefault(), { capture: true }));
	const all = page.locator(inside);
	const window = (link ? all.filter({ has: page.locator('li a') }) : all).first();
	await window.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect.poll(() => moves(window)).toBeGreaterThan(2);
	return window;
}

/** How far the first thing in it travels in half a second, in pixels. */
const moves = (window: Locator) =>
	window.evaluate(async (el) => {
		const first = el.querySelector('li, .tfe-marquee-group')!;
		const before = first.getBoundingClientRect();
		await new Promise((done) => setTimeout(done, 500));
		const after = first.getBoundingClientRect();
		return Math.hypot(after.x - before.x, after.y - before.y);
	});

/** Somewhere to press: a link that's in view, or the middle. */
const target = (window: Locator, link: boolean) =>
	window.evaluate((el, link) => {
		const middle = (one: Element) => {
			const box = one.getBoundingClientRect();
			return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		};
		if (!link) return middle(el);
		return [...el.querySelectorAll('a')].map((a) => ({ a, at: middle(a) }))
			.find(({ a, at }) => a.contains(document.elementFromPoint(at.x, at.y)))!.at;
	}, link);

for (const { name, route, link, inside } of marquees) {
	for (const press of ['tap', 'click'] as const) {
		test(`${name} keeps moving after a ${press}`, async ({ page }) => {
			const window = await open(page, route, link, inside);
			const { x, y } = await target(window, link);
			if (press === 'tap') await page.touchscreen.tap(x, y);
			else await page.mouse.click(x, y);
			await page.mouse.move(0, 0); // Pointing at it slows it down, which is a different thing.
			await page.waitForTimeout(700);
			expect(await moves(window)).toBeGreaterThan(2);
		});
	}

	test(`${name} stops for the Tab key, but not for a tap when a keyboard is in use`, async ({ page, browserName }) => {
		const window = await open(page, route, link, inside);
		const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari skips links with a plain Tab.
		// Start from a button just before it, so one Tab goes in.
		await window.evaluate((el) => {
			const start = document.createElement('button');
			start.style.cssText = 'position: fixed; top: 0; left: 0';
			el.parentElement!.before(start);
			start.focus();
		});

		// A keyboard is in use now, but a tap is still a tap.
		await page.keyboard.press('Shift');
		const { x, y } = await target(window, link);
		await page.touchscreen.tap(x, y);
		await page.waitForTimeout(700);
		expect(await moves(window)).toBeGreaterThan(2);

		await page.locator('button[style*="fixed"]').focus();
		await page.keyboard.press(tab);
		expect(await window.evaluate((el) => el.contains(document.activeElement))).toBe(true);
		await page.waitForTimeout(700); // PathMarquee glides to a stop.
		expect(await moves(window)).toBe(0);
	});
}

test('PathMarquee keeps moving after a tap between its links', async ({ page }) => {
	const window = await open(page, '/pathmarquee', true, 'main .window');
	const gap = await window.evaluate((el) => {
		const box = el.getBoundingClientRect();
		for (let y = box.top + 5; y < box.bottom; y += 10) {
			for (let x = box.left + 5; x < box.right; x += 10) {
				const there = document.elementFromPoint(x, y);
				if (there && el.contains(there) && !there.closest('a')) return { x, y };
			}
		}
	});
	await page.touchscreen.tap(gap!.x, gap!.y);
	await page.waitForTimeout(700);
	expect(await moves(window)).toBeGreaterThan(2);
});
