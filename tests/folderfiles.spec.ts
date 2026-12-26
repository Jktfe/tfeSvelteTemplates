import { test, expect, type Page } from '@playwright/test';

const wide = { width: 1024, height: 720 };

async function openFolder(page: Page) {
	if (page.viewportSize()!.width < 700) await page.setViewportSize(wide);
	await page.goto('/folderfiles', { waitUntil: 'networkidle' });
	const folder = page.getByRole('button', { name: /The Custard Creams/ });
	await folder.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'The Custard Creams folder' });
	await expect(dialog).toBeVisible();
	return {
		folder,
		dialog,
		selected: dialog.getByRole('region', { name: 'Selected' }).getByRole('button'),
		all: dialog.getByRole('region', { name: 'All items' }).getByRole('button')
	};
}

test('files can be picked with the keyboard alone', async ({ page }) => {
	const { folder, dialog, selected, all } = await openFolder(page);
	const second = await all.nth(1).getAttribute('aria-label');
	await all.first().focus();
	await page.keyboard.press('Enter');
	await expect(selected).toHaveCount(1);
	// Focus carries on to the next file, so you can keep pressing Enter.
	await expect(dialog.getByRole('button', { name: second! })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(selected).toHaveCount(2);

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(folder).toBeFocused();
	await expect(page.getByText(/^\s*Selected: /)).toContainText(second!);
});

test('files can be dragged across and back', async ({ page }) => {
	test.skip(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'A finger swipes to scroll, and taps to pick.');
	const { dialog, selected, all } = await openFolder(page);
	const left = dialog.getByRole('region', { name: 'Selected' });
	const right = dialog.getByRole('region', { name: 'All items' });
	await dialog.locator('li').first().dragTo(left.getByRole('heading'));
	await expect(selected).toHaveCount(1);
	await expect(all).toHaveCount(2);
	await left.locator('li').dragTo(right.getByRole('heading'));
	await expect(selected).toHaveCount(0);
});

test('nothing is cut off on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/folderfiles', { waitUntil: 'networkidle' });
	const cabinet = page.getByRole('region', { name: 'Filing cabinet' }).first();
	const edge = await cabinet.evaluate((el) => el.getBoundingClientRect().right);
	const parts = cabinet.locator('.ff-label, .ff-count, .ff-front, .ff-drawer');
	const right = await parts.evaluateAll((all) =>
		Math.max(...all.map((el) => el.getBoundingClientRect().right))
	);
	expect(right).toBeLessThanOrEqual(edge);
});

test('the drawer slides open where there is something to point with', async ({ page }) => {
	await page.goto('/folderfiles', { waitUntil: 'networkidle' });
	test.skip(!(await page.evaluate(() => matchMedia('(hover: hover)').matches)), 'With no pointer to peek with, the drawer stays shut.');
	const cabinet = page.getByRole('region', { name: 'Filing cabinet' }).first();
	// Measured from the first folder, so that scrolling makes no difference.
	const drawerGap = () =>
		cabinet.evaluate(
			(el) =>
				el.querySelector('.ff-drawer')!.getBoundingClientRect().top -
				el.querySelector('.ff-folder')!.getBoundingClientRect().top
		);
	const closed = await drawerGap();
	await page.keyboard.press('Tab');
	await cabinet.getByRole('button').first().focus();
	await expect.poll(drawerGap).toBeGreaterThan(closed + 40);
});

test('clicking beside the open folder closes it', async ({ page }) => {
	const { dialog, folder } = await openFolder(page);
	await page.mouse.click(4, 4);
	await expect(dialog).toBeHidden();
	// Opening with the mouse brings you back to the folder too, even in Safari.
	await folder.locator('.ff-label').click();
	await page.mouse.click(4, 4);
	await expect(folder).toBeFocused();
});

test('the focused file stays in view after several quick moves', async ({ page }) => {
	const { dialog, selected, all } = await openFolder(page);
	await page.setViewportSize({ width: 1024, height: 300 });
	// Make the cards tall, so that three files need plenty of scrolling.
	await page.addStyleTag({ content: '.ff-open li button { min-height: 150px; }' });
	await all.first().focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Enter');
	await expect(selected).toHaveCount(2);

	const focused = dialog.locator('button:focus');
	await expect(focused).toHaveAttribute('data-file');
	await expect
		.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length))
		.toBe(0);
	await expect
		.poll(() =>
			focused.evaluate((el) => {
				const header = el.closest('dialog')!.querySelector('header')!.getBoundingClientRect();
				const box = el.getBoundingClientRect();
				return box.top >= header.bottom - 1 && box.top < innerHeight - 40;
			})
		)
		.toBe(true);
});

for (const [width, height] of [
	[320, 568],
	[568, 320]
]) {
	test(`a long name in large text leaves room for the files at ${width} by ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/folderfiles', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: /The Custard Creams/ }).press('Enter');
		const dialog = page.getByRole('dialog', { name: 'The Custard Creams folder' });
		const all = dialog.locator('li button');
		await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
		const name = 'A very long folder name that keeps going well past the first line or two';
		await dialog.getByRole('heading', { level: 3 }).evaluate((el, text) => (el.textContent = text), name);
		const header = (await dialog.locator('header').boundingBox())!;
		expect(header.height).toBeLessThan(height / 2.5);
		await all.first().focus();
		await expect(all.first()).toBeInViewport({ ratio: 0.2 });
	});
}

test.describe('on a phone', () => {
	test.use({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true });

	async function tapFolder(page: Page) {
		await page.goto('/folderfiles', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: /The Custard Creams/ }).locator('.ff-tab').tap();
		return page.getByRole('dialog', { name: 'The Custard Creams folder' });
	}

	test('there is one list, and a picked file stays where it is', async ({ page }) => {
		const dialog = await tapFolder(page);
		await expect(dialog.getByRole('region')).toHaveCount(1);
		const files = dialog.locator('li button');
		const names = () => files.evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')));
		const before = await names();
		await files.nth(1).tap();
		await expect(files.nth(1)).toHaveAttribute('aria-pressed', 'true');
		expect(await names()).toEqual(before);
		await expect(dialog.getByRole('heading', { level: 4 })).toContainText('1 of 3 selected');
		await files.nth(1).tap();
		await expect(files.nth(1)).toHaveAttribute('aria-pressed', 'false');
	});

	test('the keyboard stays on the file you picked', async ({ page }) => {
		const dialog = await tapFolder(page);
		const files = dialog.locator('li button');
		for (const i of [0, 2]) {
			await files.nth(i).focus();
			await page.keyboard.press('Enter');
			await expect(files.nth(i)).toHaveAttribute('aria-pressed', 'true');
			await expect(files.nth(i)).toBeFocused();
		}
		await expect(dialog.getByRole('heading', { level: 4 })).toContainText('2 of 3 selected');
	});

	test('the name and the description of a folder line up', async ({ page }) => {
		const dialog = await tapFolder(page);
		const left = (selector: string) =>
			dialog.locator(selector).evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft));
		expect(await left('.ff-summary')).toBe(await left('h3'));
	});

	test('a swipe can always scroll, as nothing can be dragged', async ({ page }) => {
		const dialog = await tapFolder(page);
		await expect(dialog.locator('li').first()).toHaveAttribute('draggable', 'false');
	});

	test('the open folder says what it is', async ({ page }) => {
		const dialog = await tapFolder(page);
		await expect(dialog.locator('.ff-summary')).toHaveText('Twelve went in. Four came out. Nobody is talking.');
		await expect(dialog.locator('.ff-summary')).toBeVisible();
	});

	test('the drawer is shut again after a folder is closed', async ({ page }) => {
		const dialog = await tapFolder(page);
		await dialog.getByRole('button', { name: 'Close folder' }).tap();
		await expect(dialog).toBeHidden();
		const moved = () =>
			page
				.getByRole('region', { name: 'Filing cabinet' })
				.first()
				.locator('.ff-folder, .ff-drawer')
				.evaluateAll((all) => all.filter((el) => !['none', '0px'].includes(getComputedStyle(el).translate)).length);
		// Give a slide time to start before saying there wasn't one.
		await page.waitForTimeout(500);
		expect(await moved()).toBe(0);
	});
});

test('the smallest phone shows every sample line to the end', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/folderfiles', { waitUntil: 'networkidle' });
	const cabinet = page.getByRole('region', { name: 'Filing cabinet' }).first();
	const cut: string[] = [];
	const folders = await cabinet.getByRole('button').count();
	for (let i = 0; i < folders; i++) {
		await cabinet.getByRole('button').nth(i).press('Enter');
		const dialog = page.locator('dialog.ff-open[open]');
		cut.push(
			...(await dialog
				.locator('li button > span')
				.evaluateAll((all) => all.filter((el) => el.scrollHeight > el.clientHeight + 1).map((el) => el.textContent!)))
		);
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
	}
	expect(cut).toEqual([]);
});
