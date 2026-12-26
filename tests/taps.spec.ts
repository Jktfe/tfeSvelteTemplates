import { expect, test, type Page } from '@playwright/test';

/* Phones keep :hover on whatever you tapped last. Nothing should stop, or look chosen, because of it. */

async function onPhone(browser: import('@playwright/test').Browser, path: string) {
	const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
	const page = await context.newPage();
	await page.goto(test.info().project.use.baseURL + path, { waitUntil: 'networkidle' });
	return page;
}

const reel = (page: Page) => page.locator('.tfe-portfolio .tfe-marquee-window').first();
const moving = (page: Page) =>
	reel(page).locator('.tfe-marquee-track').evaluate((el) => getComputedStyle(el).animationPlayState);

test('the photo reel carries on after you tap it, or one of its photos', async ({ browser }) => {
	const page = await onPhone(browser, '/portfolio-photographer');
	await reel(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const box = (await reel(page).boundingBox())!;
	for (const y of [4, box.height / 2]) {
		await page.touchscreen.tap(box.x + box.width / 2, box.y + y);
		await expect.poll(() => moving(page)).toBe('running');
	}
	await page.context().close();
});

test('the photo reel still waits for a mouse', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Phones have no mouse.');
	await page.goto('/portfolio-photographer', { waitUntil: 'networkidle' });
	expect(await moving(page)).toBe('running');
	await reel(page).hover({ force: true, position: { x: 100, y: 4 } });
	await expect.poll(() => moving(page)).toBe('paused');
	await page.mouse.move(0, 0);
	await expect.poll(() => moving(page)).toBe('running');
});

test('a Kanban button doesn’t stay coloured after a tap', async ({ browser }) => {
	const page = await onPhone(browser, '/kanban');
	const card = page.locator('.board .tfe-kanban-card').first();
	await card.locator('summary').tap();
	const down = card.getByRole('button', { name: 'Down' });
	const colour = () => page.locator('[data-id="toast"] [data-does="down"]').evaluate((el) => getComputedStyle(el).backgroundColor);
	const before = await colour();
	await down.tap();
	await expect(page.locator('.dragon .tfe-kanban-card').nth(1)).toHaveAttribute('data-id', 'toast');
	expect(await colour()).toBe(before);
	await page.context().close();
});

test('Bold looks off once you’ve turned it off', async ({ browser }) => {
	const page = await onPhone(browser, '/richtexteditor');
	const bold = page.getByRole('button', { name: 'Bold' }).first();
	const colour = () => bold.evaluate((el) => getComputedStyle(el).backgroundColor);
	const off = await colour();
	await bold.tap();
	await expect(bold).toHaveAttribute('aria-pressed', 'true');
	await bold.tap();
	await expect(bold).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(300);
	expect(await colour()).toBe(off);
	await page.context().close();
});
