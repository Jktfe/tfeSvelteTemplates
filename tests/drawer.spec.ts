import { expect, test, type Page } from '@playwright/test';

const drawer = (page: Page) => page.locator('dialog.drawer[open]');
const openWith = (page: Page, name: string) => page.getByRole('button', { name }).click();

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
	await page.goto('/drawer', { waitUntil: 'networkidle' });
});

for (const width of [320, 1280]) {
	test(`sits on the edge of the screen, not of its parent, at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 700 });
		const side = Math.min(320, width * 0.9);
		const edges = {
			'← Left': { x: 0, y: 0, width: side, height: 700 },
			'Right →': { x: width - side, y: 0, width: side, height: 700 },
			'↑ Top': { x: 0, y: 0, width, height: 320 },
			'↓ Bottom': { x: 0, y: 380, width, height: 320 }
		};
		for (const [name, expected] of Object.entries(edges)) {
			await openWith(page, name);
			expect(await drawer(page).boundingBox()).toEqual(expected);
			await page.keyboard.press('Escape');
			await expect(drawer(page)).toHaveCount(0);
		}
	});
}

test('moves focus in, holds the page still, and gives focus back', async ({ page }) => {
	const button = page.getByRole('button', { name: 'Open form drawer' });
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByPlaceholder('Project Aurora')).toBeFocused();
	await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
	await page.keyboard.press('Escape');
	await expect(drawer(page)).toHaveCount(0);
	await expect(button).toBeFocused();
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('a click outside closes it, but dragging out of a text box does not', async ({ page }) => {
	await openWith(page, 'Open form drawer');
	await page.getByPlaceholder('Project Aurora').hover();
	const box = (await drawer(page).boundingBox())!;
	const outside = box.x / 2; // a phone leaves only a thin strip
	await page.mouse.down();
	await page.mouse.move(outside, 300);
	await page.mouse.up();
	await expect(drawer(page)).toHaveCount(1);
	// The drawer's own empty space is not outside.
	await page.mouse.click(box.x + 5, box.y + box.height - 5);
	await expect(drawer(page)).toHaveCount(1);
	await page.mouse.click(outside, 300);
	await expect(drawer(page)).toHaveCount(0);
});

test('persistent stays open until you choose a button', async ({ page }) => {
	await openWith(page, 'Open persistent drawer');
	for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
	const box = (await drawer(page).boundingBox())!;
	await page.mouse.click(box.x / 2, 300);
	await page.waitForTimeout(200);
	await expect(drawer(page)).toHaveCount(1);
	await page.getByRole('button', { name: 'Confirm' }).click();
	await expect(drawer(page)).toHaveCount(0);
});

test('Esc closes only the top layer', async ({ page }) => {
	await openWith(page, 'Open form drawer');
	await page.keyboard.press('ControlOrMeta+k');
	const launcher = page.locator('dialog.commandk[open]');
	await expect(launcher).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(launcher).toHaveCount(0);
	await expect(drawer(page)).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(drawer(page)).toHaveCount(0);
});

test('slides away with its content, then hides it', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await openWith(page, 'Open right drawer');
	const panel = page.locator('dialog.drawer[aria-label="Basic drawer demo"]');
	const heading = panel.getByText('Hello from the drawer');
	const { width } = page.viewportSize()!;
	const settled = width - Math.min(320, width * 0.9);
	await expect.poll(async () => (await panel.boundingBox())!.x).toBeCloseTo(settled, 0);

	// Read it as soon as it moves: still there, and on its way out. A busy computer can take a few frames to start.
	const during = await panel.evaluate(async (el) => {
		const start = el.getBoundingClientRect().left;
		el.querySelector('button')!.click();
		for (let i = 0; i < 30; i++) {
			await new Promise(requestAnimationFrame);
			if (el.getBoundingClientRect().left !== start) break;
		}
		return { text: el.textContent, left: el.getBoundingClientRect().left };
	});
	// Browsers that can't keep a closing dialog on top close it at once.
	if (await page.evaluate(() => CSS.supports('overlay', 'auto'))) {
		expect(during.text).toContain('Hello from the drawer');
		expect(during.left).toBeGreaterThan(settled);
		expect(during.left).toBeLessThan(width);
	} else {
		expect(during.left).toBe(0); // no longer drawn
	}
	await expect(panel).toBeHidden();
	await expect(heading).toBeHidden();
});

test('reopens straight after Esc', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const button = page.getByRole('button', { name: 'Open form drawer' });
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(drawer(page)).toHaveCount(1);
	for (let i = 0; i < 10; i++) {
		await page.keyboard.press('Escape');
		await page.keyboard.press('Enter');
	}
	await page.waitForTimeout(500);
	await expect(drawer(page)).toHaveCount(1);
	await expect(page.getByPlaceholder('Project Aurora')).toBeFocused();
});

test('follows the page, section and system theme', async ({ page }) => {
	await openWith(page, 'Open right drawer');
	const colour = () => drawer(page).evaluate((el) => getComputedStyle(el).backgroundColor);
	const light = 'rgb(255, 255, 255)';
	const dark = 'rgb(24, 25, 28)';
	const html = page.locator('html');
	const app = page.locator('.app');
	await html.evaluate((el) => el.setAttribute('data-theme', 'dark'));
	await expect.poll(colour).toBe(dark);
	await app.evaluate((el) => el.setAttribute('data-theme', 'light'));
	await expect.poll(colour).toBe(light);
	await app.evaluate((el) => el.removeAttribute('data-theme'));
	await html.evaluate((el) => el.removeAttribute('data-theme'));
	await expect.poll(colour).toBe(light);
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect.poll(colour).toBe(dark);
});

test('holding Enter opens it once, or closes it once', async ({ page }) => {
	const button = page.locator('.dr-btn--primary').first();
	const hold = async (presses: number) => {
		for (let i = 0; i < presses; i++) {
			await page.keyboard.down('Enter'); // After the first, these count as holding it.
			await page.waitForTimeout(80);
		}
		await page.keyboard.up('Enter');
	};
	// Even and odd, so it can't end up right by luck.
	for (const presses of [6, 7]) {
		await button.focus();
		await hold(presses);
		await expect(drawer(page)).toHaveCount(1);
		await hold(presses);
		await expect(drawer(page)).toHaveCount(0);
		await expect(button).toBeFocused();
	}
});

test('it is empty until it opens, and then keeps what people do in it, even after a stray tap outside', async ({ page }) => {
	const panel = page.locator('dialog.drawer[aria-label="New note form"]');
	await expect(panel.locator('textarea')).toHaveCount(0);
	await openWith(page, 'Open form drawer');
	// Something of its own that the page isn't keeping for it.
	const box = await panel.locator('textarea').elementHandle();
	await box!.evaluate((el) => (el.dataset.mark = 'the same one'));
	await page.mouse.click(4, 350);
	await expect(drawer(page)).toHaveCount(0);
	await page.waitForTimeout(600); // Give it time to finish leaving.
	await openWith(page, 'Open form drawer');
	await expect(panel.locator('textarea')).toHaveAttribute('data-mark', 'the same one');
});
