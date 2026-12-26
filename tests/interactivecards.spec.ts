import { test, expect } from '@playwright/test';

const title = 'The Bus Was Due at Four';
const preview = 'iframe[title^="InteractiveCards live gallery"]';

test('InteractiveCards loads seven local photographs, mirrors the theme and returns focus', async ({ page }) => {
	await page.goto('/interactivecards');
	const frame = page.locator(preview);
	await frame.scrollIntoViewIfNeeded();
	const gallery = frame.contentFrame().getByRole('region', { name: 'Picture gallery' });
	await expect(gallery).toBeVisible();
	await expect(frame.contentFrame().getByRole('banner')).toHaveCount(0);
	await expect(frame.contentFrame().getByRole('contentinfo')).toHaveCount(0);
	const paintings = gallery.getByRole('button', { name: /^View / });
	await expect(paintings).toHaveCount(7);
	expect(await gallery.locator('img').evaluateAll(images => Promise.all(images.map(async img => {
		const painting = img as HTMLImageElement;
		await painting.decode();
		return new URL(painting.src).origin === location.origin && painting.naturalWidth > 0;
	})))).toEqual(Array(7).fill(true));
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThan(2);
	expect(await gallery.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThan(2);
	const opener = paintings.nth(3);
	await opener.press('Enter');
	const panel = gallery.getByRole('dialog', { name: title });
	await expect(panel).toBeVisible();
	expect(await panel.evaluate(dialog => dialog.matches(':modal'))).toBe(true);
	await expect(panel.getByRole('button')).toBeFocused();
	const track = frame.contentFrame().locator('.track');
	for (const theme of ['dark', 'light']) {
		await page.locator('html').evaluate((html, value) => html.setAttribute('data-theme', value), theme);
		await expect(track).toHaveCSS('color-scheme', theme);
		await expect(panel).toHaveCSS('background-color', theme === 'dark' ? 'rgb(36, 36, 40)' : 'rgb(255, 250, 243)');
	}
	await page.keyboard.press('Escape');
	await expect(panel).toHaveCount(0);
	await expect(opener).toBeFocused();
});

test('a failed painting stays selectable and has a title in the dialog', async ({ page }) => {
	await page.route('**/food-bread.webp', route => route.fulfill({ status: 404, body: 'Missing' }));
	await page.goto('/interactivecards/sandbox');
	const opener = page.getByRole('button', { name: 'View The Oven Was On' });
	await expect(opener.locator('.fallback')).toHaveText('The Oven Was On');
	await opener.press('Space');
	await expect(page.getByRole('dialog').locator('.fallback')).toHaveText('The Oven Was On');
	await page.mouse.click(3, 3);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(opener).toBeFocused();
});

test('the centre painting opens at 320px with reduced motion and no tall spacer', async ({ page, hasTouch }) => {
	await page.setViewportSize({ width: 320, height: 760 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/interactivecards');
	const frame = page.locator(preview);
	await frame.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const gallery = frame.contentFrame().getByRole('region', { name: 'Picture gallery' });
	const painting = gallery.getByRole('button', { name: 'View ' + title });
	await expect.poll(() => painting.evaluate(button => {
		const { x, y, width, height } = button.getBoundingClientRect();
		return document.documentElement.scrollHeight <= innerHeight + 1 &&
			width > 0 && button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
	})).toBe(true);
	if (hasTouch) await painting.tap();
	else await painting.click();
	const panel = gallery.getByRole('dialog');
	await expect(panel.getByRole('heading', { name: title })).toBeVisible();
	await expect(panel).toHaveCSS('animation-name', 'none');
	const back = panel.getByRole('button', { name: 'Back to collection' });
	if (hasTouch) await back.tap();
	else await back.click();
	await expect(panel).toHaveCount(0);
});

test('without JavaScript the seven prints and titles are visible in a static gallery', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
	try {
		const page = await context.newPage();
		await page.goto(new URL('/interactivecards/sandbox', test.info().project.use.baseURL).href);
		const gallery = page.getByRole('region', { name: 'Picture gallery' });
		await expect(gallery.locator('img')).toHaveCount(7);
		await expect(gallery.getByText(title)).toBeVisible();
		await expect(gallery).toHaveCSS('display', 'grid');
		const wall = page.locator('.track');
		await expect(wall).toHaveCSS('background-color', 'rgb(27, 27, 30)');
		await page.emulateMedia({ colorScheme: 'light' });
		await expect(wall).toHaveCSS('background-color', 'rgb(243, 238, 229)');
	} finally {
		await context.close();
	}
});

test('direct scrolling sleeps at rest, ignores a hidden frame and catches up on return', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/interactivecards');
	const frame = page.locator(preview);
	await frame.scrollIntoViewIfNeeded();
	const gallery = frame.contentFrame().getByRole('region', { name: 'Picture gallery' });
	const first = gallery.locator('.card-slot').first();
	const pose = () => first.evaluate(el => (el as HTMLElement).style.transform);
	await expect.poll(pose).toContain('rotate(');
	const initial = await pose();
	const scroll = (fraction: number) => gallery.evaluate((_, part) => {
		window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * part, behavior: 'instant' });
	}, fraction);
	await scroll(0.4);
	await expect.poll(pose).not.toBe(initial);
	const moved = await pose();
	expect(await gallery.evaluate(section => Math.abs(section.getBoundingClientRect().top))).toBeLessThan(2);
	const idleWrites = () => gallery.evaluate(stage => new Promise<number>(resolve => {
		let writes = 0;
		const observer = new MutationObserver(records => { writes += records.length; });
		observer.observe(stage, { subtree: true, attributes: true, attributeFilter: ['style'] });
		window.setTimeout(() => { observer.disconnect(); resolve(writes); }, 200);
	}));
	expect(await idleWrites()).toBe(0);
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(frame).not.toBeInViewport();
	await gallery.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
	await scroll(0.8);
	expect(await idleWrites()).toBe(0);
	expect(await pose()).toBe(moved);
	await frame.scrollIntoViewIfNeeded();
	await expect.poll(pose).not.toBe(moved);
	expect(await idleWrites()).toBe(0);
});

test('keyboard users can open a painting that has scrolled beyond the stage', async ({ page, browserName }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/interactivecards/sandbox', { waitUntil: 'networkidle' });
	await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.2));
	const first = page.locator('.painting').first();
	await expect(first).not.toBeInViewport();
	// This WebKit build uses Option-Tab to include buttons in keyboard navigation.
	await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
	await expect(first).toBeFocused();
	await expect(first).toBeInViewport({ ratio: 0.95 });
	await page.keyboard.press('Enter');
	await expect(page.getByRole('dialog')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(first).toBeFocused();
});
