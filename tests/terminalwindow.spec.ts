import { expect, test, type Page } from '@playwright/test';

const kitchen = (page: Page) => page.locator('.tw-demo .tfe-terminal').first();
const windowsill = (page: Page) => page.locator('.tw-demo .tfe-terminal').last();
const skip = (page: Page) => kitchen(page).locator('.tfe-terminal-skip');
/** Stops the show at one moment, in milliseconds. */
const stopAt = (page: Page, ms: number) =>
	kitchen(page).evaluate((el, ms) => {
		for (const animation of el.getAnimations({ subtree: true })) {
			animation.pause();
			animation.currentTime = ms;
		}
	}, ms);

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/terminalwindow', { waitUntil: 'networkidle' });
});

test('it plays by itself, ends, and nothing changes size', async ({ page }) => {
	await kitchen(page).scrollIntoViewIfNeeded();
	await expect(kitchen(page)).toHaveClass(/tfe-terminal-playing/);
	await stopAt(page, 1000);
	const text = kitchen(page).locator('.tfe-terminal-text');
	await expect(text.first()).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
	await expect(kitchen(page).locator('li').nth(1)).toHaveCSS('opacity', '0');
	const during = await kitchen(page).boundingBox();
	await stopAt(page, 60_000);
	await kitchen(page).evaluate((el) => el.getAnimations({ subtree: true }).forEach((animation) => animation.finish()));
	await expect(kitchen(page)).toHaveClass(/tfe-terminal-done/);
	await expect(text.first()).toHaveCSS('color', 'rgb(248, 250, 252)');
	expect((await kitchen(page).boundingBox())!.height).toBe(during!.height);
	// The cursor blinks three times, and rests.
	await expect.poll(() => kitchen(page).evaluate((el) => el.getAnimations({ subtree: true }).length), { timeout: 5000 }).toBe(0);
});

test('it waits until it is seen', async ({ page }) => {
	await page.setViewportSize({ width: 600, height: 300 });
	await page.reload({ waitUntil: 'networkidle' });
	await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
	await expect(windowsill(page)).toHaveClass(/tfe-terminal-waiting/);
	await windowsill(page).scrollIntoViewIfNeeded();
	await windowsill(page).locator('ol').scrollIntoViewIfNeeded();
	await expect(windowsill(page)).toHaveClass(/tfe-terminal-(playing|done)/);
});

test('Skip shows it all, and a second quick press does not start it again', async ({ page }) => {
	await skip(page).dblclick();
	await expect(kitchen(page)).toHaveClass(/tfe-terminal-done/);
	await expect(skip(page)).toHaveText('Play again');
	await page.waitForTimeout(600);
	await skip(page).click();
	await expect(kitchen(page)).toHaveClass(/tfe-terminal-playing/);
	await expect(kitchen(page).locator('li').last()).toHaveCSS('opacity', '0');
});

test('holding Enter on Skip presses it once', async ({ page }) => {
	await skip(page).focus();
	await page.keyboard.down('Enter');
	await page.waitForTimeout(600);
	await page.keyboard.down('Enter'); // Still held, so this one's a repeat.
	await page.keyboard.up('Enter');
	await expect(kitchen(page)).toHaveClass(/tfe-terminal-done/);
});

test('copying by hand half way through leaves out the $ and the hidden words', async ({ page }) => {
	await stopAt(page, 1000);
	const copied = await kitchen(page).evaluate((el) => {
		getSelection()!.selectAllChildren(el.querySelector('ol')!);
		return getSelection()!.toString();
	});
	expect(copied).toContain('make tea --strength builders');
	expect(copied).toContain('The cactus says no');
	expect(copied).not.toContain('$');
	expect(copied).not.toContain('Command:');
	// See-through words need their own colours, or a selection looks blank.
	const selected = await kitchen(page).locator('.tfe-terminal-text').first().evaluate((el) => getComputedStyle(el, '::selection').color);
	expect(selected).toBe('rgb(15, 23, 42)');
});

test('printing it half way through prints every word', async ({ page }) => {
	await stopAt(page, 1000);
	await page.emulateMedia({ media: 'print' });
	await expect(kitchen(page).locator('.tfe-terminal-text').first()).toHaveCSS('color', 'rgb(0, 0, 0)');
	for (const line of await kitchen(page).locator('li').all()) await expect(line).toHaveCSS('opacity', '1');
	// Some people print background colours too, and black words on a dark window can't be read.
	const painted = await kitchen(page).evaluate((el) =>
		[el, ...el.querySelectorAll('*')].filter((part) => getComputedStyle(part).backgroundColor !== 'rgba(0, 0, 0, 0)').map((part) => part.className)
	);
	expect(painted).toEqual([]);
});

for (const media of [{ reducedMotion: 'reduce' }, { forcedColors: 'active' }] as const) {
	test(`it is all there at once with ${JSON.stringify(media)}`, async ({ page }) => {
		await page.emulateMedia(media);
		await page.reload({ waitUntil: 'networkidle' });
		await expect(kitchen(page)).toHaveClass(/tfe-terminal-still/);
		await expect(skip(page)).toHaveCount(0);
		await expect(kitchen(page).locator('li').last()).toHaveCSS('opacity', '1');
	});
}

test('it is all there without JavaScript', async ({ browser, baseURL }) => {
	const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
	await page.goto('/terminalwindow');
	await expect(kitchen(page).locator('li')).toHaveCount(8);
	await expect(kitchen(page).locator('li').last()).toHaveCSS('opacity', '1');
	await expect(kitchen(page).locator('.tfe-terminal-text').first()).toHaveCSS('color', 'rgb(248, 250, 252)');
	await page.close();
});

test('it fits at 320px, its buttons are big enough, and saying Copied moves nothing', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const buttons = windowsill(page).getByRole('button');
	for (const button of await buttons.all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	expect(await windowsill(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
	const before = [await windowsill(page).boundingBox(), await buttons.first().boundingBox()].map((box) => [box!.width, box!.height]);
	await buttons.last().click();
	const status = windowsill(page).getByRole('status');
	await expect(status).toHaveText(/Copied|Couldn’t copy/);
	const after = [await windowsill(page).boundingBox(), await buttons.first().boundingBox()].map((box) => [box!.width, box!.height]);
	expect(after).toEqual(before);
	await expect(status).toHaveText('', { timeout: 5000 });
});

test("another site's numbered lists don't number the lines", async ({ page }) => {
	await page.addStyleTag({ content: 'li { list-style: decimal; padding: 20px }' });
	await expect(kitchen(page).locator('li').first()).toHaveCSS('list-style-type', 'none');
	await expect(kitchen(page).locator('li').first()).toHaveCSS('padding-left', '0px');
});

test('a list too long for the screen still starts', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 300 });
	await page.reload({ waitUntil: 'networkidle' });
	await expect(windowsill(page)).toHaveClass(/tfe-terminal-waiting/);
	await windowsill(page).evaluate((el) => {
		const list = el.querySelector('ol')!;
		for (let i = 0; i < 60; i++) list.append(list.lastElementChild!.cloneNode(true));
		scrollTo({ top: el.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' });
	});
	await expect(windowsill(page)).toHaveClass(/tfe-terminal-(playing|done)/);
});

test('one short line at the very bottom of a page still starts', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 1000 });
	await page.reload({ waitUntil: 'networkidle' });
	await windowsill(page).evaluate((el) => {
		el.querySelector('li')!.remove();
		el.id = 'last';
		document.body.append(el);
	});
	const last = page.locator('#last');
	await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
	await expect(last).toHaveClass(/tfe-terminal-(playing|done)/);
});
