import { expect, test, type Page } from '@playwright/test';

const messages = (page: Page) => page.locator('.toast-item');
const closers = (page: Page) => messages(page).getByRole('button', { name: 'Close' });
const drawer = (page: Page) => page.locator('dialog.drawer[open]');

test.beforeEach(async ({ page }) => {
	await page.goto('/toastnotification', { waitUntil: 'networkidle' });
});

/** Presses an appliance, even when a dialog has switched it off, as your own code might. */
async function hearFrom(page: Page, ...names: string[]) {
	for (const name of names) {
		await page.locator('.tn-house button', { hasText: name }).evaluate((button: HTMLElement) => button.click());
	}
}

/** Moves every timer to this many seconds, so nobody has to wait. */
const skip = (page: Page, seconds: number) =>
	messages(page).evaluateAll((all, ms) => {
		for (const timer of all.flatMap((one) => one.getAnimations())) {
			if (Number(timer.effect!.getTiming().duration) >= 1000) timer.currentTime = ms;
		}
	}, seconds * 1000);

/** True if every × is on the screen, with nothing on top of it. */
const canPressAll = (page: Page) =>
	closers(page).evaluateAll(
		(all) =>
			all.length > 0 &&
			all.every((one) => {
				const { x, y, width, height } = one.getBoundingClientRect();
				return one.contains(document.elementFromPoint(x + width / 2, y + height / 2));
			})
	);

/** Puts a dialog on the page that fills the screen, and opens it. */
const openDialog = (page: Page, id: string, inside = 'body') =>
	page.evaluate(
		([id, inside]) => {
			const dialog = document.createElement('dialog');
			dialog.id = id;
			dialog.style.cssText = 'width: 100vw; height: 100vh; max-width: none; max-height: none';
			dialog.innerHTML = '<input />';
			document.querySelector(inside)!.append(dialog);
			dialog.showModal();
		},
		[id, inside]
	);

test('you can see a message over an open drawer, and press its button', async ({ page }) => {
	await page.getByRole('button', { name: 'Open the fridge' }).click();
	await page.getByRole('button', { name: 'Eat the pudding' }).click();
	await expect(messages(page)).toHaveText(/Malcolm/);
	await expect.poll(() => canPressAll(page)).toBe(true);
	await page.getByRole('button', { name: 'Put it back' }).click();
	await expect(messages(page)).toHaveCount(0);
	await expect(drawer(page)).toContainText('somebody’s pudding');
});

test('a message is still there after the drawer shuts', async ({ page }) => {
	await page.getByRole('button', { name: 'Open the fridge' }).click();
	await page.getByRole('button', { name: 'Eat the pudding' }).click();
	await expect(messages(page)).toHaveCount(1);
	await page.getByRole('button', { name: 'Shut the door' }).click();
	await expect(drawer(page)).toHaveCount(0);
	await expect.poll(() => canPressAll(page)).toBe(true);
});

test('it follows whichever dialog is on top, and gets out of one that the page removes', async ({ page }) => {
	await hearFrom(page, 'Smoke alarm');
	await openDialog(page, 'one');
	await expect.poll(() => canPressAll(page)).toBe(true);
	await openDialog(page, 'two', '#one');
	await expect.poll(() => canPressAll(page)).toBe(true);
	await page.evaluate(() => document.querySelector<HTMLDialogElement>('#two')!.close());
	await expect.poll(() => canPressAll(page)).toBe(true);
	await page.evaluate(() => document.querySelector('#one')!.remove());
	await expect(messages(page)).toHaveCount(1);
	await expect.poll(() => canPressAll(page)).toBe(true);
});

test('Esc closes the dialog, and leaves the message alone', async ({ page }) => {
	await openDialog(page, 'one');
	await hearFrom(page, 'Smoke alarm');
	await expect(messages(page)).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(page.locator('#one')).toBeHidden();
	await expect(messages(page)).toBeVisible();
});

test('pressing a message does not shut a dialog that only checks where you pressed', async ({ page }) => {
	await openDialog(page, 'one');
	await page.evaluate(() => {
		const dialog = document.querySelector<HTMLDialogElement>('#one')!;
		dialog.style.cssText = 'width: 100px; height: 100px; margin: 0'; // In the other corner.
		for (const type of ['pointerdown', 'mousedown', 'click']) {
			dialog.addEventListener(type, (event) => {
				const { clientX, clientY } = event as MouseEvent;
				if (clientX > 100 || clientY > 100) dialog.close();
			});
		}
	});
	await hearFrom(page, 'Smoke alarm', 'Kettle');
	await expect(messages(page)).toHaveCount(2);
	await page.getByRole('button', { name: 'Boil again' }).click();
	await expect(page.getByText('See you in an hour')).toBeVisible();
	await closers(page).first().click();
	await expect(page.getByText('Dinner’s ready.')).toHaveCount(0);
	await expect(page.locator('#one')).toBeVisible();
});

test('after moving, the boxes that speak are there before the words are', async ({ page }) => {
	await openDialog(page, 'one');
	const wait = page.evaluate(
		() =>
			new Promise<number>((done) => {
				let moved = 0;
				new MutationObserver(() => {
					const box = document.querySelector('#one [role="status"]');
					if (box && !moved) moved = performance.now();
					if (box?.querySelector('.toast-item')) done(performance.now() - moved);
				}).observe(document, { childList: true, subtree: true });
			})
	);
	await hearFrom(page, 'Fridge', 'Washing machine');
	expect(await wait).toBeGreaterThan(80);
});

test('it leaves after 5 seconds, but errors and buttons wait for you', async ({ page }) => {
	await hearFrom(page, 'Fridge', 'Smoke alarm', 'Kettle');
	await expect(messages(page)).toHaveCount(3);
	await page.mouse.move(1, 1);
	await skip(page, 4.9);
	await expect(messages(page)).toHaveCount(2);
	await expect(page.getByText('Dinner’s ready.')).toBeVisible();
	await expect(page.getByText('You boiled me')).toBeVisible();
});

test('time stands still while a mouse is on it', async ({ page, isMobile }) => {
	test.skip(isMobile, 'There is no mouse.');
	await hearFrom(page, 'Fridge');
	await messages(page).hover();
	await skip(page, 4.8);
	await page.waitForTimeout(500);
	await expect(messages(page)).toHaveCount(1);
	await page.mouse.move(1, 1);
	await page.waitForTimeout(1000);
	await expect(messages(page)).toHaveCount(1); // They always get 2 more seconds.
	await expect(messages(page)).toHaveCount(0);
});

test('time stands still while the keyboard is on it', async ({ page }) => {
	await hearFrom(page, 'Fridge');
	await closers(page).focus();
	await skip(page, 4.8);
	await page.waitForTimeout(500);
	await expect(messages(page)).toHaveCount(1);
	await closers(page).blur();
	await page.waitForTimeout(1000);
	await expect(messages(page)).toHaveCount(1); // They always get 2 more seconds.
	await expect(messages(page)).toHaveCount(0);
});

test('time stands still while you look at another tab', async ({ page }) => {
	const lookAway = (away: boolean) =>
		page.evaluate((away) => {
			Object.defineProperty(document, 'hidden', { value: away, configurable: true });
			document.dispatchEvent(new Event('visibilitychange'));
		}, away);
	await page.mouse.move(1, 1);
	await lookAway(true);
	await hearFrom(page, 'Fridge');
	await expect(messages(page)).toHaveCount(1);
	await skip(page, 4.8);
	await page.waitForTimeout(500);
	await expect(messages(page)).toHaveCount(1);
	await lookAway(false);
	await page.waitForTimeout(1000);
	await expect(messages(page)).toHaveCount(1); // They always get 2 more seconds.
	await expect(messages(page)).toHaveCount(0);
});

test('CSS that cuts every animation short does not cut the message short', async ({ page }) => {
	await page.addStyleTag({ content: '* { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important }' });
	await hearFrom(page, 'Fridge');
	await page.waitForTimeout(500);
	await expect(messages(page)).toHaveCount(1);
});

test('three errors do not keep the others off the screen, and it all fits', async ({ page }) => {
	await hearFrom(page, 'Smoke alarm', 'Smoke alarm', 'Smoke alarm', 'Fridge', 'Fridge', 'Fridge');
	await expect(messages(page)).toHaveCount(4);
	await expect(page.getByText('That’s four times')).toBeVisible();
	await expect(page.getByText('counting the cheese')).toHaveCount(0);
	await page.mouse.move(1, 1);
	await expect.poll(() => canPressAll(page)).toBe(true);

	await skip(page, 4.9);
	await expect(page.getByText('counting the cheese')).toBeVisible(); // It waited for its turn.
	await page.getByRole('button', { name: 'and 1 more' }).click();
	await expect(page.getByRole('alert').locator('.toast-item')).toHaveCount(3);
});

test('an error is never folded away to make room for something milder', async ({ page }) => {
	await hearFrom(page, 'Smoke alarm', 'Kettle', 'Robot vacuum');
	await expect(page.getByRole('button', { name: 'and 1 more' })).toBeVisible();
	await expect(page.getByText('Dinner’s ready.')).toBeVisible();
	await expect(page.getByText('under the sofa')).toBeVisible(); // The newer of the two milder ones.
	await expect(page.getByText('You boiled me')).toHaveCount(0);
});

test('closing one moves the keyboard to the next, then back to where you were', async ({ page }) => {
	const kettle = page.locator('.tn-house button', { hasText: 'Kettle' });
	await hearFrom(page, 'Smoke alarm', 'Smoke alarm');
	await expect(messages(page)).toHaveCount(2);
	await kettle.focus();
	await closers(page).first().focus();
	// After the first, these count as the key being held.
	for (let i = 0; i < 8; i++) {
		await page.keyboard.down('Enter');
		await page.waitForTimeout(30);
	}
	await page.keyboard.up('Enter');
	await expect(messages(page)).toHaveCount(1);
	await expect(closers(page)).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(messages(page)).toHaveCount(0);
	await expect(kettle).toBeFocused();
});

test('the buttons are big enough for a thumb, and the page never scrolls sideways', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await hearFrom(page, 'Kettle', 'Robot vacuum', 'Fridge');
	await expect(messages(page)).toHaveCount(3);
	for (const button of await messages(page).getByRole('button').all()) {
		const { width, height } = (await button.boundingBox())!;
		expect(Math.min(width, height)).toBeGreaterThanOrEqual(43.9);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('it still works in a browser without popovers', async ({ page }) => {
	await page.addInitScript(() => {
		delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
	});
	await page.reload({ waitUntil: 'networkidle' });
	await page.addStyleTag({ content: '[popover]:not(:popover-open) { display: block !important }' }); // As that browser would.
	await hearFrom(page, 'Smoke alarm');
	await expect.poll(() => canPressAll(page)).toBe(true);
});
