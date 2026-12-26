import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page) {
	await page.goto('/pendulum', { waitUntil: 'networkidle' });
	return page.locator('.pendulum');
}

const center = (locator: Locator) => locator.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

/** Ends every swing, so the next push starts from still. */
const settle = (page: Page) => page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));

/** Watches it on every frame, and gives each angle in degrees. */
function watch(pendulum: Locator, ms: number) {
	return pendulum.locator('.hanging').evaluate(
		(hanging, ms) =>
			new Promise<number[]>((done) => {
				const angles: number[] = [];
				const start = performance.now();
				const look = () => {
					const m = new DOMMatrix(getComputedStyle(hanging).transform);
					angles.push((Math.atan2(m.b, m.a) * 180) / Math.PI);
					if (performance.now() - start < ms) requestAnimationFrame(look);
					else done(angles);
				};
				look();
			}),
		ms
	);
}

const furthest = (angles: number[]) => Math.max(...angles.map(Math.abs));

test('it swings when it first scrolls into view, then settles', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 400 }); // Short, so the lanterns start off the screen.
	const lantern = (await open(page)).nth(1);
	expect(await lantern.locator('.hanging').evaluate((el) => el.getAnimations().length)).toBe(0);
	await center(lantern);
	expect(furthest(await watch(lantern, 1200))).toBeGreaterThan(5);
	await expect.poll(() => lantern.locator('.hanging').evaluate((el) => el.getAnimations().length), { timeout: 8000 }).toBe(0);
	expect(furthest(await watch(lantern, 100))).toBe(0);
});

test('ringing starts from still, and ringing again adds to the swing', async ({ page }) => {
	const bell = (await open(page)).last();
	await center(bell);
	await page.waitForTimeout(200);
	await settle(page);
	const ring = page.getByRole('button', { name: 'Ring the bell' });

	const starts = () => bell.locator('.hanging').evaluate((el) => el.getAnimations().map((a) => (a.effect as KeyframeEffect).getKeyframes()[0].transform));
	const first = watch(bell, 1000);
	await ring.focus();
	await page.keyboard.press('Enter');
	const angles = await first;
	expect(furthest(angles)).toBeGreaterThan(12);
	expect(furthest(angles)).toBeLessThanOrEqual(24);

	await page.keyboard.press('Enter');
	const pushes = await starts();
	expect(pushes).toHaveLength(2);
	// Each push starts at nothing, so adding one can't make it jump.
	for (const push of pushes) expect(push).toMatch(/^rotate\(-?0deg\)$/);
	await expect(page.getByText('Rung 2 times.')).toBeVisible();
});

test('the rope turns with what hangs from it', async ({ page }) => {
	const sign = (await open(page)).first();
	await center(sign);
	await page.waitForTimeout(300);
	const [ropeTurns, top] = await sign.evaluate((el) => {
		const hanging = el.querySelector('.hanging')!;
		return [hanging.contains(el.querySelector('.rope')), getComputedStyle(hanging).transformOrigin];
	});
	expect(ropeTurns).toBe(true);
	expect(top).toMatch(/px 0px$/);
});

test('brushing past pushes it the way the pointer is going', async ({ page, isMobile }) => {
	test.skip(isMobile, 'needs a mouse');
	const lantern = (await open(page)).nth(3);
	await center(lantern);
	await page.waitForTimeout(200);
	const box = (await lantern.boundingBox())!;
	for (const [from, direction] of [[-15, -1], [box.width + 15, 1]]) {
		await page.mouse.move(box.x + from, box.y + 60);
		await settle(page);
		const angles = watch(lantern, 700);
		await page.mouse.move(box.x + box.width / 2 - direction * -5, box.y + 60, { steps: 6 });
		const first = (await angles).find((angle) => Math.abs(angle) > 2)!;
		expect(Math.sign(first)).toBe(direction);
	}
});

test('it does not go over the top', async ({ page }) => {
	const bell = (await open(page)).last();
	await center(bell);
	const ring = page.getByRole('button', { name: 'Ring the bell' });
	const angles = watch(bell, 1500);
	for (let i = 0; i < 15; i++) await ring.click();
	expect(furthest(await angles)).toBeLessThan(75);
});

test('with less motion, it hangs still', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const bell = (await open(page)).last();
	await center(bell);
	const angles = watch(bell, 500);
	await page.getByRole('button', { name: 'Ring the bell' }).click();
	expect(furthest(await angles)).toBe(0);
});

test('swinging never makes a small phone scroll sideways', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const all = await open(page);
	await center(all.first());
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
