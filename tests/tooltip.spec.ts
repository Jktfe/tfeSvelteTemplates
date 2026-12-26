import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/tooltip');
	await page.waitForLoadState('networkidle');
});

test('waits, shows beside the button, and closes on Escape', async ({ page }) => {
	const bold = page.getByRole('button', { name: 'Bold' });
	const tip = page.locator('.tip', { hasText: 'Make the text bold' });
	await bold.hover();
	await expect(tip).toBeVisible();
	const [button, bubble] = [await bold.boundingBox(), await tip.locator('.bubble').boundingBox()];
	expect(bubble!.y + bubble!.height).toBeLessThanOrEqual(button!.y);
	await page.keyboard.press('Escape');
	await expect(tip).toBeHidden();
});

test('flips to stay on screen when there is no room above', async ({ page }) => {
	const bold = page.getByRole('button', { name: 'Bold' });
	await bold.evaluate((el) => {
		el.closest<HTMLElement>('.tfe-tooltip')!.style.cssText += ';position:fixed;top:0;left:0;z-index:99999';
	});
	await bold.hover();
	const bubble = page.locator('.tip', { hasText: 'Make the text bold' }).locator('.bubble');
	await expect(bubble).toBeVisible();
	const box = await bubble.boundingBox();
	expect(box!.x).toBeGreaterThanOrEqual(0);
	expect(box!.y).toBeGreaterThan(0);
});

test('keyboard focus keeps the tip open after the pointer leaves', async ({ page }) => {
	const bold = page.getByRole('button', { name: 'Bold' });
	const tip = page.locator('.tip', { hasText: 'Make the text bold' });
	await page.keyboard.press('Shift'); // Tells the browser a keyboard is in use.
	await bold.focus();
	await bold.hover();
	await expect(tip).toBeVisible();
	await page.mouse.move(0, 0);
	await page.waitForTimeout(400);
	await expect(tip).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(tip).toBeHidden();
});

// Take the newer features away, so the browser falls back to our older CSS.
async function removeSupport(page: Page, features: RegExp) {
	await page.evaluate((source) => {
		for (const sheet of document.styleSheets) {
			for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
				const rule = sheet.cssRules[i];
				if (rule instanceof CSSSupportsRule && new RegExp(source).test(rule.conditionText)) sheet.deleteRule(i);
			}
		}
		for (const tip of document.querySelectorAll<HTMLElement>('.tip')) {
			tip.style.removeProperty('position-area');
			tip.style.removeProperty('position-anchor');
		}
	}, features.source);
}

test('without anchor positioning, the tip is a caption at the bottom', async ({ page }) => {
	await removeSupport(page, /position-area/);
	await page.getByRole('button', { name: 'Bold' }).hover();
	const bubble = page.locator('.tip.open .bubble');
	await expect(bubble).toBeInViewport({ ratio: 1 });
	expect((await bubble.boundingBox())!.y).toBeGreaterThan(page.viewportSize()!.height - 100);
});

test('without popovers, the tip sits above the button', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.addInitScript(() => Reflect.deleteProperty(HTMLElement.prototype, 'togglePopover'));
	await page.reload();
	await page.waitForLoadState('networkidle');
	await removeSupport(page, /position-area|popover-open/);
	await page.locator('.tip').evaluateAll((tips) => tips.forEach((tip) => tip.removeAttribute('popover')));

	const button = page.getByRole('button', { name: 'Right', exact: true });
	await button.hover();
	const bubble = page.locator('.tip.open .bubble');
	await expect(bubble).toBeInViewport({ ratio: 1 });
	const [above, below] = [(await bubble.boundingBox())!, (await button.boundingBox())!];
	expect(above.y + above.height).toBeLessThanOrEqual(below.y);
	expect(below.y - (above.y + above.height)).toBeLessThan(20);
	expect(errors).toEqual([]);
});

for (const hideDelay of [0, 400]) {
	test(`stays in place while it closes, after a wait of ${hideDelay}ms`, async ({ page }) => {
		const bold = page.getByRole('button', { name: 'Bold' });
		const tip = page.locator('.tip', { hasText: 'Make the text bold' });
		// At the edge of the screen, where the browser has to nudge the tip sideways.
		await bold.evaluate((el) => {
			el.closest<HTMLElement>('.tfe-tooltip')!.style.cssText += ';position:fixed;top:200px;left:0;z-index:99999';
		});
		await tip.evaluate((el, wait) => el.style.setProperty('--hide-delay', `${wait}ms`), hideDelay);
		await bold.hover();
		await expect(tip).toBeVisible();
		await page.waitForTimeout(400);
		const { before, places, shownAfter } = await tip.evaluate(async (el) => {
			const place = () => {
				const { left, top } = el.querySelector('.bubble')!.getBoundingClientRect();
				return `${Math.round(left)},${Math.round(top)}`;
			};
			const before = place();
			const places = new Set<string>();
			const start = performance.now();
			let shownAfter = 0;
			window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
			while (performance.now() - start < 900) {
				await new Promise(requestAnimationFrame);
				if (!el.checkVisibility({ visibilityProperty: true })) break;
				places.add(place());
				shownAfter = performance.now() - start;
			}
			return { before, places: [...places], shownAfter };
		});
		expect(places).toEqual([before]);
		expect(shownAfter).toBeGreaterThanOrEqual(hideDelay);
		await expect(tip).toBeHidden();
	});
}

test('leaves nothing open after the pointer brushes past, or when motion is off', async ({ page }) => {
	const bold = page.getByRole('button', { name: 'Bold' });
	const tip = page.locator('.tip', { hasText: 'Make the text bold' });
	const isOpen = () => tip.evaluate((el) => el.matches(':popover-open'));
	await bold.hover();
	await expect.poll(isOpen).toBe(true);
	await page.mouse.move(0, 0);
	await expect.poll(isOpen).toBe(false);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await bold.hover();
	await expect(tip).toBeVisible();
	await page.keyboard.press('Escape');
	await expect.poll(isOpen).toBe(false);
});
