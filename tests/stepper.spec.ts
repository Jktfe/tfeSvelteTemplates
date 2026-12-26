import { expect, test, type Page } from '@playwright/test';

const steps = (page: Page, section: string) => page.locator(`.${section} .step`);

test.beforeEach(async ({ page }) => {
	await page.goto('/stepper', { waitUntil: 'networkidle' });
});

test('says which steps are done, whether or not they can be pressed', async ({ page }) => {
	await page.locator('.scene button').click();
	await expect(steps(page, 'cat').first()).toHaveAccessibleName('Step 1 of 5, done: Hide the carrier');
	await expect(steps(page, 'cat').nth(1)).toHaveAttribute('aria-current', 'step');
	await expect(steps(page, 'toast').first()).toContainText('Step 1 of 4, done:');
	await expect(page.locator('.stepper [aria-current="step"]')).toHaveCount(4);
});

test('whistling sends you back to the start, and the keyboard keeps its place', async ({ page }) => {
	const button = page.locator('.scene button');
	await button.focus();
	await button.press('Enter');
	await button.press('Enter');
	await expect(page.locator('.scene')).toContainText('The cat knows');
	await expect(steps(page, 'cat').first()).toHaveAttribute('aria-current', 'step');
	await expect(button).toBeFocused();
});

test('a step you’ve reached takes you back, and keeps the keyboard', async ({ page }) => {
	const toast = steps(page, 'colours');
	await toast.nth(1).focus();
	await toast.nth(1).press('Enter');
	await expect(toast.nth(1)).toHaveAttribute('aria-current', 'step');
	await expect(toast.nth(1)).toBeFocused();
});

test('the keyboard stays put when its step is switched off', async ({ page }) => {
	const toast = steps(page, 'colours');
	await toast.nth(3).focus();
	// Go back some other way, without moving the keyboard.
	await toast.first().evaluate((step: HTMLElement) => step.click());
	await expect(toast.nth(3)).toHaveAttribute('aria-disabled', 'true');
	await expect(toast.nth(3)).toBeFocused();
});

test('a step to come can’t be pressed, and Tab skips it', async ({ page }) => {
	const toast = steps(page, 'colours');
	await toast.nth(5).click({ force: true });
	await expect(toast.nth(3)).toHaveAttribute('aria-current', 'step');
	await expect(toast.nth(4)).toHaveAttribute('tabindex', '-1');
	await expect(toast.nth(3)).not.toHaveAttribute('tabindex');
});

test('names show when there’s room, and only the current one when there isn’t', async ({ page }) => {
	for (const [width, room] of [[820, true], [780, false], [254, false]] as const) {
		await page.locator('.colours').evaluate((el: HTMLElement, w) => (el.style.width = `${w}px`), width);
		const caption = page.locator('.colours .stepper p');
		await expect(caption).toBeVisible({ visible: !room });
		await expect(page.locator('.colours .name').first()).toBeVisible({ visible: room });
		if (!room) await expect(caption).toHaveText(/Step 4 of 7\s+Butter/);
	}
});

test('five names need less room than seven', async ({ page }) => {
	const cat = page.locator('.cat');
	// The panel has padding, so this makes the width the room its steps get.
	await cat.evaluate((el: HTMLElement) => (el.style.boxSizing = 'content-box'));
	await cat.evaluate((el: HTMLElement) => (el.style.width = '600px'));
	await expect(cat.locator('.name').first()).toBeVisible();
	await cat.evaluate((el: HTMLElement) => (el.style.width = '560px'));
	await expect(cat.locator('.name').first()).toBeHidden();
	await expect(steps(page, 'cat').first()).toHaveAccessibleName('Step 1 of 5: Hide the carrier');
});

test('long words are never cut into pieces', async ({ page }) => {
	const section = page.locator('.colours');
	await section.locator('.name').evaluateAll((all) => all.forEach((el) => (el.textContent = 'Accommodation')));
	for (const width of [500, 580, 660, 740, 810, 900]) {
		const lines = await section.evaluate((el: HTMLElement, w) => {
			el.style.width = `${w}px`;
			return [...el.querySelectorAll('.name')].map((name) => {
				const words = document.createRange();
				words.selectNodeContents(name);
				return words.getClientRects().length;
			});
		}, width);
		expect(Math.max(...lines), `at ${width}px`).toBeLessThanOrEqual(1);
	}
});

test('shares a row on a small phone without sticking out', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	for (const section of ['colours', 'toast']) {
		const over = await page.locator(`.${section} .stepper`).evaluate((el) => {
			const row = document.createElement('div');
			row.style.cssText = 'display: flex; width: 250px';
			el.before(row);
			row.append('Hi', el);
			return el.getBoundingClientRect().right - row.getBoundingClientRect().right;
		});
		expect(over, section).toBeLessThanOrEqual(0.5);
	}
});

test('seven steps fit across a small phone, and don’t overlap', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const boxes = await steps(page, 'colours').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()));
	for (const [i, box] of boxes.entries()) {
		expect(box.width).toBeGreaterThanOrEqual(32);
		expect(box.height).toBeGreaterThanOrEqual(44);
		if (i) expect(box.left).toBeGreaterThanOrEqual(boxes[i - 1].right - 0.5);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the form goes on with Enter, and remembers what you typed', async ({ page }) => {
	const form = page.locator('.booking form');
	await form.locator('input').press('Enter');
	await expect(steps(page, 'booking').first()).toHaveAttribute('aria-current', 'step'); // It's still empty.
	await form.locator('input').fill('Biscuit');
	await form.locator('input').press('Enter');
	await expect(page.getByLabel('What’s the matter?')).toBeFocused();
	await page.keyboard.type('Too smug');
	await page.keyboard.press('Enter');
	await expect(form).toContainText('Biscuit: Too smug.');
	await steps(page, 'booking').first().click();
	await expect(page.getByLabel('What’s your cat called?')).toHaveValue('Biscuit');
	await expect(page.getByLabel('What’s your cat called?')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByLabel('What’s the matter?')).toHaveValue('Too smug');
});

test('finishing ticks every step', async ({ page }) => {
	const next = page.getByRole('button', { name: 'Next step' });
	for (let i = 0; i < 4; i++) await next.click();
	await expect(page.locator('.colours li.done')).toHaveCount(7);
	await expect(page.locator('.colours [aria-current]')).toHaveCount(0);
});

test('right to left, the lines still join the right steps', async ({ page }) => {
	await page.locator('.colours').evaluate((el: HTMLElement) => (el.dir = 'rtl'));
	const [first, second] = await steps(page, 'colours').evaluateAll((all) => all.slice(0, 2).map((el) => el.getBoundingClientRect().left));
	expect(first).toBeGreaterThan(second);
	const line = await page.locator('.colours li').first().evaluate((el) => getComputedStyle(el, '::after').right);
	expect(parseFloat(line)).toBeGreaterThan(0);
});

test('in high contrast, the lines are still there', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend to be in high contrast.');
	await page.emulateMedia({ forcedColors: 'active' });
	const line = await page.locator('.colours li').first().evaluate((el) => {
		const { borderTopWidth, borderTopColor } = getComputedStyle(el, '::after');
		return { borderTopWidth, borderTopColor };
	});
	expect(line.borderTopWidth).toBe('2px');
	expect(line.borderTopColor).not.toBe('rgb(255, 255, 255)');
});
