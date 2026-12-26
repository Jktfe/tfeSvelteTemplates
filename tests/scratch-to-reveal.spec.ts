import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, n = 0) {
	await page.goto('/scratchtoreveal', { waitUntil: 'networkidle' });
	const card = page.locator('.tfe-scratch-card').nth(n);
	await expect(card).toHaveClass(/ready/);
	await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return card;
}

const expectOpen = async (card: Locator) => {
	await expect(card.locator('.content')).not.toHaveAttribute('inert');
	await expect(card.locator('.cover')).toBeHidden();
};
const expectCovered = async (card: Locator) => {
	await card.page().waitForTimeout(150);
	await expect(card.locator('.content')).toHaveAttribute('inert');
	await expect(card.locator('.cover')).toBeVisible();
};

/** Drags through places on the card, from 0 to 1 each way. Each step is one jump, like a very fast hand. */
async function drag(card: Locator, points: number[][], button: 'left' | 'right' = 'left') {
	const box = (await card.boundingBox())!;
	const { mouse } = card.page();
	for (const [i, [x, y]] of points.entries()) {
		await mouse.move(box.x + x * box.width, box.y + y * box.height);
		if (i === 0) await mouse.down({ button });
	}
}

const rubItAll = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68].flatMap((y, i) => (i % 2 ? [[0.98, y], [0.02, y]] : [[0.02, y], [0.98, y]]));

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
	test(`scratching off half of it reveals the rest, with motion set to ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		const card = await open(page);
		await drag(card, [[0.02, 0.2], [0.98, 0.2]]);
		await page.mouse.up();
		await expectCovered(card); // One swipe isn't enough.
		await drag(card, rubItAll);
		await expectCovered(card); // Not until they let go.
		await page.mouse.up();
		await expectOpen(card);

		await page.getByRole('button', { name: 'Try another card' }).click();
		await expectCovered(card);
		await expect(card.locator('mask path')).toHaveAttribute('d', '');
	});
}

test('a fast swipe leaves a solid line, not dots', async ({ page }) => {
	const card = await open(page);
	await drag(card, [[0.1, 0.2], [0.9, 0.2]]);
	await page.mouse.up();
	// Ask the browser what the mask cuts away, half-way between the two places the mouse was seen.
	const cut = await card.locator('mask path').evaluate((path: SVGPathElement) => {
		const { width, height } = path.ownerSVGElement!.getBoundingClientRect();
		return path.isPointInStroke(new DOMPoint(width * 0.5, height * 0.2));
	});
	expect(cut).toBe(true);
});

test('the prize cannot be reached early by Tab or a screen reader', async ({ page, browserName }) => {
	const card = await open(page, 1);
	await expect(card.getByText('A dino-snore.')).toBeVisible(); // There, but covered.
	await card.locator('.content').evaluate((el) => el.insertAdjacentHTML('beforeend', '<button id="prize">Prize</button>'));
	/** What a screen reader is given. Playwright's own snapshot takes no notice of inert. */
	const heard = async () => {
		const { nodes } = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree');
		return JSON.stringify(nodes.filter((node) => !node.ignored).map((node) => node.name?.value));
	};
	if (browserName === 'chromium') expect(await heard()).not.toContain('dino-snore');
	const canFocus = () =>
		card.locator('#prize').evaluate((el: HTMLElement) => {
			el.focus();
			return document.activeElement === el;
		});
	expect(await canFocus()).toBe(false);

	await card.getByRole('button', { name: 'I give up' }).evaluate((el: HTMLElement) => el.click());
	await expectOpen(card);
	await expect(card.locator('.content')).toBeFocused();
	if (browserName === 'chromium') expect(await heard()).toContain('dino-snore');
	expect(await canFocus()).toBe(true);
});

test('buttons inside work from the keyboard once it is revealed', async ({ page }) => {
	const card = await open(page, 1);
	await card.locator('.content').evaluate((el) => {
		el.innerHTML = '<button onclick="this.textContent = \'Copied\'">Copy</button>';
	});
	await card.getByRole('button', { name: 'I give up' }).focus();
	await page.keyboard.press('Enter');
	await expectOpen(card);
	await card.getByRole('button', { name: 'Copy' }).focus();
	await page.keyboard.press('Enter');
	await expect(card.getByRole('button')).toHaveText('Copied');
});

test('a new card is never already scratched', async ({ page }) => {
	const card = await open(page);
	await drag(card, [[0.1, 0.2], [0.9, 0.2]]);
	await page.mouse.up();
	await expect(card.locator('mask path')).toHaveAttribute('d', /L/);
	await page.getByRole('button', { name: 'Try another card' }).click();
	await expect(card.locator('mask path')).toHaveAttribute('d', '');
	await expectCovered(card);
});

test('a tap leaves the hint where it is', async ({ page }) => {
	const card = await open(page);
	await drag(card, [[0.5, 0.2]]);
	await page.mouse.up();
	await page.waitForTimeout(300);
	await expect(card.locator('.cover p')).toHaveCSS('opacity', '1');
	await drag(card, [[0.4, 0.2], [0.6, 0.2]]);
	await expect(card.locator('.cover p')).toHaveCSS('opacity', '0');
	await page.mouse.up();
});

test('the hint fades away, instead of vanishing', async ({ page }) => {
	const card = await open(page);
	const hint = card.locator('.cover p');
	const height = (await hint.boundingBox())!.height;
	await drag(card, [[0.4, 0.2], [0.6, 0.2]]);
	await expect(hint).toHaveCSS('opacity', '0');
	// It keeps its space. Tailwind has a class called "hidden" that would take it off the page.
	expect((await hint.boundingBox())?.height).toBe(height);
	await page.mouse.up();
});

test('covering a card again keeps keyboard focus', async ({ page }) => {
	const card = await open(page);
	await card.getByRole('button').click();
	await expectOpen(card);
	const again = page.getByRole('button', { name: 'Try another card' });
	await again.focus();
	await page.keyboard.press('Enter');
	await expectCovered(card);
	await expect(again).toBeFocused();
});

test('right-clicks and second fingers do not scratch', async ({ page }) => {
	const card = await open(page);
	await drag(card, rubItAll, 'right');
	await page.mouse.up({ button: 'right' });
	await card.locator('.coating').evaluate((el) => void el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, isPrimary: false, bubbles: true })));
	await expect(card.locator('mask path')).toHaveAttribute('d', '');
	await expectCovered(card);
});

test('on a phone, sideways scratches and up or down scrolls', async ({ page, browser, browserName }) => {
	const card = await open(page);
	await expect(card.locator('.coating')).toHaveCSS('touch-action', 'pan-y');
	test.skip(browserName !== 'chromium', 'only Chromium lets a test swipe');

	const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
	const phone = await context.newPage();
	const touched = await open(phone);
	const cdp = await context.newCDPSession(phone);
	const scrolled = () => phone.evaluate(() => scrollY);
	/** Swipes across the card, and says how far the page moved. */
	const swipe = async (dx: number, dy: number) => {
		await touched.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		const before = await scrolled();
		const box = (await touched.boundingBox())!;
		const at = (i: number) => [{ x: box.x + box.width * (dx ? 0.1 : 0.5) + dx * i, y: box.y + box.height * (dx ? 0.2 : 0.6) + dy * i }];
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
		for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		// The page glides on after a swipe, so wait until it stops.
		let y = -1;
		while (y !== (y = await scrolled())) await phone.waitForTimeout(200);
		return y - before;
	};
	const scratches = () => touched.locator('mask path').getAttribute('d');
	const hint = touched.locator('.cover p');

	// Rubbing up and down first: the page moves, and the card still says what to do.
	expect(await swipe(0, -14)).toBeGreaterThan(50);
	expect(await scratches()).toBe('');
	await expect(hint).toHaveCSS('opacity', '1');

	expect(await swipe(20, 0)).toBe(0);
	const scratched = await scratches();
	expect(scratched).toContain('L');
	await expect(hint).toHaveCSS('opacity', '0');

	// Scrolling past later keeps what's been scratched so far.
	await swipe(0, 14);
	expect(await scratches()).toBe(scratched);
	await context.close();
});

test('without JavaScript there is no coating', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/scratchtoreveal');
	await expect(page.locator('.cover').first()).toBeHidden();
	await expect(page.locator('.content').first()).not.toHaveAttribute('inert');
	await context.close();
});

/** Opens the page with its scripts held back. */
async function openWithSlowScripts(page: Page, scripts: 'fail' | Promise<void>) {
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() !== 'script') return route.continue();
		if (scripts === 'fail') return route.abort();
		await scripts;
		await route.continue();
	});
	await page.goto('/scratchtoreveal', { waitUntil: 'commit' });
	const card = page.locator('.tfe-scratch-card').first();
	await expect(card.locator('.cover')).toBeVisible(); // Covered from the start, so there's no peeking.
	return card;
}

test('the coating lifts by itself if the script never arrives', async ({ page }) => {
	test.setTimeout(30_000);
	const card = await openWithSlowScripts(page, 'fail');
	await expect(card.locator('.cover')).toBeHidden({ timeout: 13_000 });
	await expectOpen(card);
});

test('the coating does not come back if the script arrives late', async ({ page }) => {
	test.setTimeout(45_000);
	let arrive = () => {};
	const card = await openWithSlowScripts(page, new Promise((resolve) => (arrive = resolve)));
	await expect(card.locator('.cover')).toBeHidden({ timeout: 13_000 });
	arrive();
	await expect(card).toHaveClass(/open/, { timeout: 15_000 }); // The script has started.
	await expectOpen(card);
});

test('everything fits a narrow card, with long words', async ({ page }) => {
	const card = await open(page, 1);
	const outside = await card.evaluate((el) => {
		el.parentElement!.style.width = '150px';
		el.querySelector('.cover p')!.firstChild!.textContent = 'WWWWWWWWWWWW 스크래치하여 확인하세요';
		el.querySelector('.cover button')!.textContent = 'Donaudampfschifffahrtsgesellschaft';
		const box = el.getBoundingClientRect();
		return [...el.querySelectorAll('.cover p, .cover button')].filter((part) => {
			const { left, right, top, bottom } = part.getBoundingClientRect();
			return left < box.left || right > box.right || top < box.top || bottom > box.bottom || part.scrollWidth > part.clientWidth + 1;
		}).length;
	});
	expect(outside).toBe(0);
});
