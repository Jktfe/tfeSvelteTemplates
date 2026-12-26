import { expect, test, type Page } from '@playwright/test';

const sentence = (page: Page) => page.getByText('to search this site').locator('.shortcut');

/** Pretends to be another computer, and writes down everything that's drawn, frame by frame. */
async function visit(page: Page, platform: string) {
	await page.addInitScript((platform) => {
		Object.defineProperty(navigator, 'platform', { get: () => platform });
		const seen: string[] = [];
		Object.assign(window, { seen });
		const look = () => {
			const one = document.querySelector<HTMLElement>('.kb-demo p > .shortcut');
			// Until its CSS arrives, there's nothing to measure.
			if (one && getComputedStyle(one).position === 'relative') {
				const keys = getComputedStyle(one).visibility === 'hidden' ? 'blank' : [...one.querySelectorAll('.key')].map((key) => key.textContent).join(' ');
				const now = `${keys}, ${Math.round(one.getBoundingClientRect().width)}px`;
				if (seen.at(-1) !== now) seen.push(now);
			}
			requestAnimationFrame(look);
		};
		look();
	}, platform);
	await page.goto('/kbdshortcut', { waitUntil: 'networkidle' });
	await expect(sentence(page)).toBeVisible();
	return page.evaluate(() => (window as unknown as { seen: string[] }).seen);
}

test('Windows sees Ctrl, never ⌘ or the Windows key, and nothing moves', async ({ page }) => {
	const seen = await visit(page, 'Win32');
	expect(seen.at(-1)).toContain('Ctrl K');
	expect(seen.join()).not.toMatch(/⌘|Win/);
	expect(new Set(seen.map((one) => one.split(', ')[1])).size).toBe(1);
});

test('a Mac sees ⌘', async ({ page }) => {
	const seen = await visit(page, 'MacIntel');
	expect(seen.at(-1)).toContain('⌘ K');
	if (seen.length > 1) expect(seen[0]).toContain('blank');
});

test('the search button in our header stays still on a Mac', async ({ page }) => {
	await page.addInitScript(() => {
		const places = new Set<string>();
		Object.assign(window, { places });
		const look = () => {
			const button = document.querySelector('.tool.search');
			if (button && getComputedStyle(button).display === 'flex') {
				const { left, width } = button.getBoundingClientRect();
				places.add(`${Math.round(left)}, ${Math.round(width)}px wide`);
			}
			requestAnimationFrame(look);
		};
		look();
	});
	await visit(page, 'MacIntel');
	expect(await page.evaluate(() => [...(window as unknown as { places: Set<string> }).places])).toHaveLength(1);
});

test('a screen reader gets words, not symbols', async ({ page }) => {
	await visit(page, 'MacIntel');
	await expect(page.getByText('to search this site')).toMatchAriaSnapshot('- paragraph: Press Command K to search this site. That one really works.');
});

for (const css of ['', '* { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important }']) {
	test(`without JavaScript it waits a second, then guesses${css && ', even if the page cuts animations short'}`, async ({ browser, baseURL }) => {
		const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
		await page.route('**/kbdshortcut', async (route) => {
			const response = await route.fetch();
			await route.fulfill({ response, body: (await response.text()).replace('</head>', `<style>${css} .shortcut { animation-play-state: paused !important }</style></head>`) });
		});
		await page.goto('/kbdshortcut');
		// The wait is paused, and moved on by hand, so it doesn't matter how busy the computer is.
		const after = (ms: number) => sentence(page).evaluate((el, ms) => el.getAnimations().forEach((wait) => (wait.currentTime = ms)), ms);
		await after(950);
		await expect(sentence(page)).toBeHidden();
		await expect(sentence(page).locator('.key')).toHaveText(['Ctrl', 'K']);
		await after(1050);
		await expect(sentence(page)).toBeVisible();
		await page.close();
	});
}

test('the keys stay in order on a page written from right to left', async ({ page }) => {
	await visit(page, 'Win32');
	await page.locator('html').evaluate((el) => el.setAttribute('dir', 'rtl'));
	const [ctrl, k] = await sentence(page).locator('.key').all();
	expect((await ctrl.boundingBox())!.x).toBeLessThan((await k.boundingBox())!.x);
});

test('any key presses the Any key, but only once if you hold it', async ({ page }) => {
	await visit(page, 'Win32');
	const any = page.getByRole('button', { name: 'Any' });
	const says = page.locator('.kb-any + p');
	await any.focus();
	await page.keyboard.press('q');
	await expect(says).toContainText('You found me');
	for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	await expect(says).toContainText('Forty years');
});

test('holding Tab still moves past the Any key', async ({ page }) => {
	await visit(page, 'Win32');
	const any = page.getByRole('button', { name: 'Any' });
	await any.focus();
	const stopped = await any.evaluate((el) => !el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', repeat: true, bubbles: true, cancelable: true })));
	expect(stopped).toBe(false);
});

test('nothing goes over the side, even with very large text', async ({ page }) => {
	await visit(page, 'Win32');
	await page.locator('.kb-life').evaluate((el) => (el.style.fontSize = '2rem'));
	const spill = await page.locator('.kb-life').evaluate((el) => el.scrollWidth - el.clientWidth);
	expect(spill).toBeLessThanOrEqual(0);
});
