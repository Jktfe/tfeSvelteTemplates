import { expect, test, type Locator } from '@playwright/test';

async function checkSize(view: Locator) {
	const first = view.locator('.pane-primary');
	const join = view.getByRole('slider');
	const size = await first.evaluate((el) => el.getBoundingClientRect().width);
	const available =
		size +
		(await view.locator('.pane-secondary').evaluate((el) => el.getBoundingClientRect().width));
	const spoken = await join.evaluate((el) => parseFloat(el.getAttribute('aria-valuetext')!));
	expect(Math.abs((available * spoken) / 100 - size)).toBeLessThan(1);
}
test('the announced size agrees with the space the first pane gets', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 850 });
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	const view = page.locator('.split-view').first();
	await checkSize(view);
	const range = view.getByRole('slider');
	for (const [key, value] of [
		['Home', '20'],
		['End', '80'],
		['ArrowLeft', '79'],
		['ArrowRight', '80']
	]) {
		await range.press(key);
		await expect(range).toHaveAttribute('aria-valuetext', value + '%');
		await checkSize(view);
	}
});

test('both panes stack without a second scroll area in a narrow column', async ({ page }) => {
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	const view = page.locator('.split-view');
	await page.locator('.office').evaluate((el) => (el.style.maxWidth = '300px'));
	await expect(view.getByRole('slider')).toBeHidden();
	await expect(page.getByText('Put the inbox on top')).toBeHidden();
	await expect(view.locator('.pane-primary')).toHaveCSS('overflow', 'visible');
	await view.getByRole('button', { name: /Dad/ }).click();
	await expect(view.getByRole('heading', { name: 'Toolbox key' })).toBeVisible();
	expect(await view.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('folding removes the inbox from Tab and restores the same share', async ({
	page,
	browserName
}) => {
	await page.setViewportSize({ width: 1250, height: 860 });
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	const view = page.locator('.split-view'),
		toggle = view.locator('.splitter button'),
		range = view.getByRole('slider');
	await range.press('ArrowRight');
	await toggle.press('Enter');
	await expect(range).toBeHidden();
	await expect(view.getByRole('button', { name: /June/ })).toHaveCount(0);
	await page.keyboard.press(browserName === 'webkit' ? 'Shift+Alt+Tab' : 'Shift+Tab');
	await expect(page.getByLabel('Put the inbox on top')).toBeFocused();
	await toggle.press('Enter');
	await expect(range).toHaveValue('41');
	await range.focus();
	await page.setViewportSize({ width: 320, height: 740 });
	await expect(range).toBeHidden();
	await page.setViewportSize({ width: 1250, height: 860 });
	await expect(range).toHaveValue('41');
	await checkSize(view);
});

for (const layout of ['rtl', 'vertical', 'horizontal']) {
	test('dragging over an iframe in ' + layout, async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 850 });
		await page.goto('/splitview', { waitUntil: 'networkidle' });
		const view = page.locator('.split-view'),
			slider = view.getByRole('slider');
		if (layout === 'rtl') await view.evaluate((el) => el.setAttribute('dir', 'rtl'));
		if (layout === 'vertical') await page.getByLabel('Put the inbox on top').check();
		await view.locator('.pane-secondary').evaluate((el) => {
			const frame = document.createElement('iframe');
			frame.style.cssText = 'width:100%;height:100%';
			el.replaceChildren(frame);
		});
		await view.scrollIntoViewIfNeeded();
		const grip = (await view.locator('.splitter span').boundingBox())!;
		const x = grip.x + 22,
			y = grip.y + 22;
		await page.mouse.move(x, y);
		await page.mouse.down();
		const dx = layout === 'rtl' ? -1 : 1;
		await page.mouse.move(
			x + (layout === 'vertical' ? 0 : dx * 190),
			y + (layout === 'vertical' ? 95 : 0)
		);
		await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(60);
		await page.mouse.move(x, y, { steps: 6 });
		await page.mouse.up();
		await expect(slider).toHaveValue('40');
		for (const key of ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']) {
			const before = Number(await slider.inputValue());
			await slider.press(key);
			expect(Math.abs(Number(await slider.inputValue()) - before)).toBe(1);
			if (layout !== 'vertical') await checkSize(view);
		}
	});
}

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the inbox and letter are readable before the controls arrive', async ({ page }) => {
		await page.goto('/splitview');
		const view = page.locator('.split-view');
		await expect(view.locator('.pane-primary')).toBeVisible();
		await expect(view.locator('.pane-secondary')).toBeVisible();
		await expect(view.locator('.splitter')).toBeHidden();
		await expect(view.locator('article')).toContainText('The photograph');
	});
});

test('the demo keeps its join when the site sidebar appears', async ({ page }) => {
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	for (const width of [1024, 1025, 1100, 1280]) {
		await page.setViewportSize({ width, height: 860 });
		await expect(page.getByRole('slider', { name: 'Inbox width' })).toBeVisible();
	}
});

test('a vertical split can fold around a horizontal split without changing it', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 860 });
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	// Keep the generated Svelte CSS classes on the inner layout while the outer one changes.
	await page.locator('.split-container').evaluate((el) => {
		const inner = el.cloneNode(true) as HTMLElement;
		el.querySelector('.pane-secondary')!.replaceChildren(inner);
	});
	await page.getByLabel('Put the inbox on top').check();
	const inner = page.locator('.pane-secondary > .split-container');
	const outerButton = page.locator('.splitter button').first();
	for (const folded of [false, true, false]) {
		await expect(outerButton).toHaveAttribute('aria-expanded', String(!folded));
		await expect(inner.locator('.pane-primary')).toBeVisible();
		await expect(inner.locator('input')).toHaveCSS('writing-mode', 'horizontal-tb');
		await expect(inner.locator('.splitter button')).toHaveCSS('align-self', 'start');
		await outerButton.click();
	}
});

for (const vertical of [true, false]) {
	test(
		'arrows follow the physical join ' + (vertical ? 'vertically' : 'in RTL'),
		async ({ page }) => {
			await page.setViewportSize({ width: 1280, height: 850 });
			await page.goto('/splitview', { waitUntil: 'networkidle' });
			const view = page.locator('.split-view');
			if (vertical) await page.getByLabel('Put the inbox on top').check();
			else await view.evaluate((el) => el.setAttribute('dir', 'rtl'));
			const grip = view.locator('.splitter span');
			const position = async () =>
				(await grip.boundingBox())![vertical ? 'y' : 'x'] -
				(await view.boundingBox())![vertical ? 'y' : 'x'];
			const range = view.getByRole('slider');
			const start = await position();
			for (let i = 0; i < 5; i++) await range.press(vertical ? 'ArrowDown' : 'ArrowRight');
			expect(await position()).toBeGreaterThan(start);
			for (let i = 0; i < 5; i++) await range.press(vertical ? 'ArrowUp' : 'ArrowLeft');
			expect(await position()).toBeCloseTo(start);
		}
	);
}
test('holding Enter folds once', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 850 });
	await page.goto('/splitview', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: 'First pane' });
	await button.focus();
	await page.keyboard.down('Enter');
	await page.keyboard.down('Enter');
	await page.keyboard.up('Enter');
	expect(await button.getAttribute('aria-expanded')).toBe('false');
});
