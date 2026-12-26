import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, n = 0) {
	await page.goto('/gesturegate', { waitUntil: 'networkidle' });
	const gate = page.locator('.gate').nth(n);
	await expect(gate).toHaveClass(/ready/);
	await gate.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	return gate;
}

const expectOpen = (gate: Locator) => expect(gate.locator('.content')).not.toHaveAttribute('inert');
const expectShut = async (gate: Locator) => {
	await gate.page().waitForTimeout(150);
	await expect(gate.locator('.content')).toHaveAttribute('inert');
};

/** Draws through places on the pad, which is 100 wide. Leaves the button down. */
async function draw(gate: Locator, points: number[][], button: 'left' | 'right' = 'left') {
	const box = (await gate.locator('.pad').boundingBox())!;
	const { mouse } = gate.page();
	for (const [i, [x, y]] of points.entries()) {
		await mouse.move(box.x + (x / 100) * box.width, box.y + (y / 100) * box.height);
		if (i === 0) await mouse.down({ button });
	}
}

const circle = (radius = 36, steps = 32) =>
	Array.from({ length: steps + 1 }, (_, i) => {
		const angle = (i / steps) * 2 * Math.PI;
		return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
	});
const tick = [[18, 52], [25, 60], [33, 70], [40, 78], [55, 58], [70, 38], [82, 22]];

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
	test(`a circle opens it, with motion set to ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		const gate = await open(page);
		await expect(gate.locator('.content')).toHaveCSS('filter', /blur/);
		await draw(gate, circle());
		await expectShut(gate); // Not until they let go.
		await page.mouse.up();
		await expectOpen(gate);
		await expect(gate.locator('.veil')).toBeHidden();
		await expect(gate.locator('.content')).toHaveCSS('filter', 'none');

		await page.getByRole('button', { name: 'Let it frost over' }).click();
		await expectShut(gate);
		await expect(gate.locator('.veil')).toBeVisible();
	});
}

test('the hole grows a little at a time', async ({ page }) => {
	const gate = await open(page);
	await gate.locator('.veil').evaluate((veil) => {
		const sizes: number[] = ((window as unknown as { sizes: number[] }).sizes = []);
		const look = () => {
			const style = getComputedStyle(veil);
			if (style.maskImage !== 'none' && style.visibility === 'visible') sizes.push(parseFloat(style.getPropertyValue('--gesture-gate-hole')));
			requestAnimationFrame(look);
		};
		look();
	});
	await draw(gate, circle());
	await page.mouse.up();
	await expect(gate.locator('.veil')).toBeHidden();
	const sizes = await page.evaluate(() => (window as unknown as { sizes: number[] }).sizes);
	expect(sizes.filter((size) => size > 10 && size < 90).length).toBeGreaterThan(5);
	expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
});

test('a quick circle counts', async ({ page }) => {
	const gate = await open(page);
	await draw(gate, circle(36, 9));
	await page.mouse.up();
	await expectOpen(gate);
});

test('a tick opens the second one, and a circle does not', async ({ page }) => {
	const gate = await open(page, 1);
	await draw(gate, circle());
	await page.mouse.up();
	await expectShut(gate);
	await expect(gate.getByRole('status')).toHaveText('Not quite. Follow the dotted line.');
	await draw(gate, tick);
	await page.mouse.up();
	await expectOpen(gate);
});

test('tiny squiggles, taps and right-clicks do nothing', async ({ page }) => {
	const gate = await open(page);
	await draw(gate, circle(4));
	await page.mouse.up();
	await expectShut(gate);
	await gate.locator('.pad').click();
	await expectShut(gate);
	await expect(gate.getByRole('status')).toHaveText('Draw a circle to open');
	await draw(gate, circle(), 'right');
	await page.mouse.up({ button: 'right' });
	await expectShut(gate);
});

const interruptions: Record<string, (pad: Locator) => Promise<void>> = {
	'the browser cancelling it': (pad) => pad.evaluate((el) => void el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, isPrimary: true, bubbles: true }))),
	'a second finger': (pad) => pad.evaluate((el) => void el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, isPrimary: false, bubbles: true }))),
	'switching window': (pad) => pad.evaluate(() => void window.dispatchEvent(new Event('blur')))
};
for (const [name, interrupt] of Object.entries(interruptions)) {
	test(`${name} throws the drawing away`, async ({ page }) => {
		const gate = await open(page);
		await draw(gate, circle());
		await interrupt(gate.locator('.pad'));
		await page.mouse.up();
		await expectShut(gate);
	});
}

test('another mouse button joining in throws the drawing away', async ({ page }) => {
	const gate = await open(page);
	const points = circle();
	await draw(gate, points.slice(0, 16));
	await page.mouse.down({ button: 'right' });
	const box = (await gate.locator('.pad').boundingBox())!;
	for (const [x, y] of points.slice(16)) await page.mouse.move(box.x + (x / 100) * box.width, box.y + (y / 100) * box.height);
	await page.mouse.up({ button: 'right' });
	await page.mouse.up();
	await expectShut(gate);
});

test('a click from a screen reader opens it, on the second go', async ({ page }) => {
	const gate = await open(page);
	const button = gate.getByRole('button');
	await button.evaluate((el: HTMLElement) => el.click());
	await expectShut(gate);
	await expect(gate.getByRole('status')).toHaveText('Press the button again to open');
	await page.waitForTimeout(600);
	await button.evaluate((el: HTMLElement) => el.click());
	await expectOpen(gate);
});

for (const key of ['Enter', 'Space']) {
	test(`pressing ${key} twice opens it and moves inside, but holding it does not`, async ({ page }) => {
		const gate = await open(page, 1);
		await gate.getByRole('button').focus();
		for (let i = 0; i < 12; i++) {
			await page.keyboard.down(key);
			await page.waitForTimeout(80);
		}
		await page.keyboard.up(key);
		await expectShut(gate);
		await page.waitForTimeout(600);
		await page.keyboard.press(key);
		await expectOpen(gate);
		await expect(gate.locator('.content')).toBeFocused();
	});
}

test('a finger can scroll past it', async ({ page, browser, browserName }) => {
	const gate = await open(page);
	await expect(gate.locator('.veil')).toHaveCSS('touch-action', 'auto');
	test.skip(browserName !== 'chromium', 'only Chromium lets a test swipe');

	const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
	const phone = await context.newPage();
	const box = (await (await open(phone)).boundingBox())!;
	const before = await phone.evaluate(() => scrollY);
	const cdp = await context.newCDPSession(phone);
	const x = box.x + 20;
	const y = box.y + box.height * 0.8;
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
	for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 12 }] });
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await expect.poll(() => phone.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
	await context.close();
});

test('without JavaScript, people simply see what is inside', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/gesturegate');
	const gate = page.locator('.gate').nth(1);
	await expect(gate.locator('.veil')).toBeHidden();
	await expect(gate.locator('.content')).toHaveCSS('filter', 'none');
	await expect(gate.locator('.content')).not.toHaveAttribute('inert');
	await context.close();
});

test('the pad stays on screen beside very tall content', async ({ page }) => {
	const gate = await open(page);
	await gate.locator('.content').evaluate((el) => (el.style.height = '4000px'));
	for (const block of ['start', 'center', 'end'] as const) {
		await gate.evaluate((el, block) => el.scrollIntoView({ block, behavior: 'instant' }), block);
		await expect(gate.locator('.pad')).toBeInViewport({ ratio: 1 });
		await expect(gate.getByRole('button')).toBeInViewport({ ratio: 1 });
	}
});

test('everything fits a narrow column, with long words', async ({ page }) => {
	const gate = await open(page, 1);
	await gate.evaluate((el) => {
		el.parentElement!.style.width = '160px';
		el.querySelector('.veil button')!.textContent = 'Donaudampfschifffahrtsgesellschaft';
		el.querySelector('.veil p')!.textContent = 'Donaudampfschifffahrtsgesellschaft';
	});
	const outside = await gate.evaluate((el) => {
		const box = el.getBoundingClientRect();
		return [...el.querySelectorAll('.veil p, .pad, .veil button')].filter((part) => {
			const { left, right, top, bottom } = part.getBoundingClientRect();
			return left < box.left || right > box.right || top < box.top || bottom > box.bottom || part.scrollWidth > part.clientWidth + 1;
		}).length;
	});
	expect(outside).toBe(0);
});

/** Opens the page with its scripts held back. */
async function openWithSlowScripts(page: Page, scripts: 'fail' | Promise<void>) {
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() !== 'script') return route.continue();
		if (scripts === 'fail') return route.abort();
		await scripts;
		await route.continue();
	});
	await page.goto('/gesturegate', { waitUntil: 'commit' });
	const gate = page.locator('.gate').first();
	await expect(gate.locator('.veil')).toBeVisible();
	await expect(gate.locator('.content')).toHaveCSS('filter', /blur/);
	return gate;
}

test('the frost clears by itself if the script never arrives', async ({ page }) => {
	test.setTimeout(30_000);
	const gate = await openWithSlowScripts(page, 'fail');
	await expect(gate.locator('.veil')).toBeHidden({ timeout: 13_000 });
	await expect(gate.locator('.content')).toHaveCSS('filter', /none|blur\(0px\)/);
	await expect(gate.locator('.content')).not.toHaveAttribute('inert');
});

test('the frost does not come back if the script arrives late', async ({ page }) => {
	test.setTimeout(45_000);
	let arrive = () => {};
	const gate = await openWithSlowScripts(page, new Promise((resolve) => (arrive = resolve)));
	await expect(gate.locator('.veil')).toBeHidden({ timeout: 13_000 });
	arrive();
	await expect(gate).toHaveClass(/open/, { timeout: 15_000 }); // The script has started.
	await expect(gate.locator('.veil')).toBeHidden();
	await expectOpen(gate);
	await page.getByRole('button', { name: 'Let it frost over' }).click();
	await expectShut(gate);
	await expect(gate.locator('.veil')).toBeVisible();
});

test('the frost stays under a pop-up that overlaps it', async ({ page }) => {
	const gate = await open(page);
	const onTop = await gate.evaluate((el) => {
		el.insertAdjacentHTML('afterend', '<div id="pop-up" style="position: relative; height: 80px; margin-top: -80px; background: gold"></div>');
		const box = document.querySelector('#pop-up')!.getBoundingClientRect();
		return document.elementFromPoint(box.x + box.width / 2, box.y + 10)!.id;
	});
	expect(onTop).toBe('pop-up');
});

test('the demo keeps keyboard focus when its window is closed', async ({ page }) => {
	const gate = await open(page);
	await draw(gate, circle());
	await page.mouse.up();
	await expectOpen(gate);
	const close = page.getByRole('button', { name: 'Let it frost over' });
	await close.focus();
	await page.keyboard.press('Enter');
	await expectShut(gate);
	await expect(close).toBeFocused();
});
