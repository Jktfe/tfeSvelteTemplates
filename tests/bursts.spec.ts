import { expect, test, type Page } from '@playwright/test';

// ConfettiBurst and ClickSpark: things that fly out, and are gone a moment later.

const rock = (page: Page) => page.getByRole('button', { name: 'Hit the rock' });
const win = (page: Page, name: string) => page.getByRole('checkbox', { name });

async function open(page: Page, route: string) {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto(route, { waitUntil: 'networkidle' });
}

/** Holds everything still, this many milliseconds in, and gives the middle of each flying thing. */
const freeze = (page: Page, ms: number) =>
	page.evaluate((ms) => {
		const layer = document.querySelector('.burst')!;
		for (const animation of layer.getAnimations({ subtree: true })) {
			animation.pause();
			animation.currentTime = ms;
		}
		return [...layer.children].map((piece) => {
			const box = piece.getBoundingClientRect();
			return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		});
	}, ms);

const middle = async (target: ReturnType<typeof rock>) => {
	const box = (await target.boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test('confetti bursts from the box you ticked, goes up, and comes down', async ({ page }) => {
	await open(page, '/confettiburst');
	const box = win(page, 'Got out of bed');
	await box.focus();
	await page.keyboard.press('Space'); // There's no pointer to follow, so this is the harder case.
	const from = await middle(box);
	const start = await freeze(page, 0);
	expect(start).toHaveLength(100);
	expect(Math.max(...start.map(({ x, y }) => Math.hypot(x - from.x, y - from.y)))).toBeLessThan(25);
	const average = (pieces: typeof start) => pieces.reduce((sum, { y }) => sum + y, 0) / pieces.length;
	const up = average(await freeze(page, 600));
	expect(up).toBeLessThan(from.y - 100);
	expect(average(await freeze(page, 1900))).toBeGreaterThan(up + 100);
});

test('a second burst leaves the first one flying, and everything is tidied away', async ({ page }) => {
	await open(page, '/confettiburst');
	await win(page, 'Got out of bed').click();
	await win(page, 'Ate a vegetable').click();
	await expect(page.locator('.burst')).toHaveCount(2);
	await expect(page.locator('.burst').last()).toContainText('carrotleekpea');
	await expect(page.locator('.burst')).toHaveCount(0, { timeout: 5000 });
});

test('confetti is on top of an open dialog', async ({ page }) => {
	await open(page, '/confettiburst');
	// The browser stacks dialogs and popovers in the order they open, so the confetti needs to be an open popover.
	const onTop = await page.evaluate(async () => {
		document.body.appendChild(document.createElement('dialog')).showModal();
		document.querySelector<HTMLInputElement>('.wins input')!.click();
		await new Promise(requestAnimationFrame);
		return document.querySelector('.burst')!.matches(':popover-open');
	});
	expect(onTop).toBe(true);
});

test('sparks fly from the pointer', async ({ page }) => {
	await open(page, '/clickspark');
	await rock(page).click({ position: { x: 60, y: 50 } });
	const box = (await rock(page).boundingBox())!;
	const sparks = await freeze(page, 0);
	expect(sparks).toHaveLength(10);
	for (const { x, y } of sparks) expect(Math.hypot(x - box.x - 60, y - box.y - 50)).toBeLessThan(6);
	const flown = await freeze(page, 590);
	expect(Math.hypot(flown[0].x - sparks[0].x, flown[0].y - sparks[0].y)).toBeGreaterThan(60);
});

test('with the keyboard, sparks fly from the middle of the button', async ({ page }) => {
	await open(page, '/clickspark');
	await rock(page).focus();
	await page.keyboard.press('Enter');
	const { x, y } = await middle(rock(page));
	for (const spark of await freeze(page, 0)) expect(Math.hypot(spark.x - x, spark.y - y)).toBeLessThan(6);
});

test('sparks at the edge never make the page scroll sideways', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page, '/clickspark');
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	const width = (await rock(page).boundingBox())!.width;
	await rock(page).click({ position: { x: width - 40, y: 90 } });
	await expect(page.locator('.burst')).toHaveCount(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('five hits open the rock', async ({ page }) => {
	await open(page, '/clickspark');
	for (let i = 0; i < 5; i++) await rock(page).click();
	await expect(page.getByText('It was a potato.')).toBeVisible();
	await page.getByRole('button', { name: 'Put it back' }).click();
	await expect(rock(page)).toBeVisible();
});

test('with less motion, nothing flies and everything still works', async ({ page }) => {
	await open(page, '/clickspark');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await rock(page).click();
	await expect(page.getByText('It felt that.')).toBeVisible();
	await expect(page.locator('.burst')).toBeHidden();
	await page.goto('/confettiburst', { waitUntil: 'networkidle' });
	for (const box of await page.locator('.wins input').all()) await box.click();
	await expect(page.getByText('What a day.')).toBeVisible();
	expect(await page.locator('.burst').evaluateAll((all) => all.every((el) => !el.checkVisibility()))).toBe(true);
});
