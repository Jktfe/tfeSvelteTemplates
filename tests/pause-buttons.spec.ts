import { expect, test, type Locator } from '@playwright/test';

/** Pages with something to read that moves by itself, the part that moves, and what goes round it. */
const moving = [
	['orbitalring', '.orbital-ring__slot', '.orbital-fit'],
	['cardwall', '.cw-track', '.cw-wall']
];

/** How far it goes in a third of a second. */
async function distance(part: Locator) {
	return part.evaluate(async (el) => {
		const before = el.getBoundingClientRect();
		await new Promise((done) => setTimeout(done, 300));
		const after = el.getBoundingClientRect();
		return Math.hypot(after.x - before.x, after.y - before.y);
	});
}

for (const [route, part, wrapper] of moving) {
	test(`${route} can be stopped with a press, or from the keyboard`, async ({ page }) => {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const component = page.locator(`.cp-demo__shell ${wrapper}`).first();
		const thing = component.locator(part).first();
		const button = component.getByRole('button', { name: 'Pause', exact: true });
		await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect.poll(() => distance(thing)).toBeGreaterThan(0.3);

		if (test.info().project.use.hasTouch) await button.tap();
		else await button.click();
		await page.mouse.move(0, 0); // So that it isn't still because of the mouse.
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect.poll(() => distance(thing)).toBe(0);
		const stopped = await thing.boundingBox();

		await button.press('Enter');
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		await expect.poll(() => distance(thing)).toBeGreaterThan(0.3);
		const moved = await thing.boundingBox();
		// It carries on from where it was, and doesn't jump back to the start.
		expect(Math.hypot(moved!.x - stopped!.x, moved!.y - stopped!.y)).toBeLessThan(160);

		await button.press('Space');
		await expect.poll(() => distance(thing)).toBe(0);
		const { width, height } = (await button.boundingBox())!;
		expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
	});

	test(`${route} is still, with no button, for people who want less motion`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const component = page.locator(`.cp-demo__shell ${wrapper}`).first();
		await expect(component.locator(part).first()).toBeAttached();
		expect(await distance(component.locator(part).first())).toBe(0);
		await expect(component.getByRole('button', { name: 'Pause', exact: true })).toBeHidden();
	});
}

test('a tap on the ring doesn’t stop it for good', async ({ page }) => {
	test.skip(!test.info().project.use.hasTouch, 'Needs a touch screen.');
	await page.goto('/orbitalring', { waitUntil: 'networkidle' });
	const ring = page.locator('.cp-demo__shell .orbital-fit').first();
	await ring.scrollIntoViewIfNeeded();
	await ring.tap();
	await expect.poll(() => distance(ring.locator('.orbital-ring__slot').first())).toBeGreaterThan(0.3);
});

test('Tab only stops on the Cardwall tiles that a screen reader can read', async ({ page }) => {
	await page.goto('/cardwall', { waitUntil: 'networkidle' });
	const wall = page.locator('.cw-wall').first();
	await expect(wall.locator('[aria-hidden="false"] .cw-tile[tabindex="0"]')).not.toHaveCount(0);
	await expect(wall.locator('[aria-hidden="true"] .cw-tile[tabindex]')).toHaveCount(0);
	// The hidden ones look the same, so a click still has to pin them.
	const hidden = wall.locator('[aria-hidden="true"] .cw-tile').first();
	await hidden.dispatchEvent('click');
	await expect(wall.locator('.cw-pin-readout')).toBeVisible();
});
