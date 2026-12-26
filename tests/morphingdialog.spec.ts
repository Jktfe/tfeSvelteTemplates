import { expect, test, type Page } from '@playwright/test';

const dialog = (page: Page) => page.locator('dialog.morphing-dialog[open]');
const card = (page: Page) => page.locator('.md-door').first();

async function visit(page: Page, reducedMotion: 'reduce' | 'no-preference') {
	await page.emulateMedia({ reducedMotion, colorScheme: 'light' });
	await page.goto('/morphingdialog', { waitUntil: 'networkidle' });
}

/** Clicks, then reports where the browser starts and ends the morph. */
function watchMorph(page: Page, selector: string) {
	return page.evaluate(async (selector) => {
		document.querySelector<HTMLElement>(selector)!.click();
		for (let i = 0; i < 120; i++) {
			await new Promise(requestAnimationFrame);
			const group = document
				.getAnimations()
				.find((a) => (a.effect as KeyframeEffect).pseudoElement?.includes('group(morph-'));
			if (!group) continue;
			const effect = group.effect as KeyframeEffect;
			const place = () => {
				const style = getComputedStyle(document.documentElement, effect.pseudoElement);
				const { e, f } = new DOMMatrix(style.transform);
				return [e, f, parseFloat(style.width), parseFloat(style.height)].map(Math.round);
			};
			group.pause();
			group.currentTime = 0;
			const from = place();
			const duration = Number(effect.getTiming().duration);
			group.currentTime = duration - 0.01;
			const to = place();
			group.play();
			return { from, to, duration };
		}
		return null;
	}, selector);
}

/** Waits for the movement to finish. */
const still = (page: Page) => expect(page.locator('[style*="view-transition-name"]')).toHaveCount(0);

async function hold(page: Page, presses = 25) {
	for (let i = 0; i < presses; i++) {
		await page.keyboard.down('Enter'); // After the first, these count as the key being held.
		await page.waitForTimeout(33);
	}
	await page.keyboard.up('Enter');
	await still(page);
}

const boxOf = async (locator: ReturnType<typeof card>) => {
	const { x, y, width, height } = (await locator.boundingBox())!;
	return [x, y, width, height].map(Math.round);
};

function expectClose(actual: number[], expected: number[]) {
	actual.forEach((n, i) => expect(Math.abs(n - expected[i])).toBeLessThanOrEqual(2));
}

test('grows out of the card and shrinks back into it', async ({ page }) => {
	await visit(page, 'no-preference');
	await card(page).scrollIntoViewIfNeeded();
	const cardBox = await boxOf(card(page));

	const opening = (await watchMorph(page, '.md-door'))!;
	expectClose(opening.from, cardBox);
	expect(opening.duration).toBe(400);
	await still(page);
	const dialogBox = await boxOf(dialog(page));
	expectClose(opening.to, dialogBox);

	const closing = (await watchMorph(page, 'dialog[open] .tfe-dialog-close'))!;
	expectClose(closing.from, dialogBox);
	expectClose(closing.to, cardBox);
	await expect(dialog(page)).toHaveCount(0);
});

for (const width of [320, 1280]) {
	test(`sits in the middle of the screen at ${width}px`, async ({ page }) => {
		await visit(page, 'reduce');
		await page.setViewportSize({ width, height: 800 });
		for (const [trigger, wanted] of [['.md-door', 560], ['.md-biscuit', 416]] as const) {
			await page.locator(trigger).first().click();
			const box = (await dialog(page).boundingBox())!;
			expect(box.width).toBe(Math.min(wanted, width - 32));
			expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);
			expect(box.y + box.height / 2).toBeCloseTo(400, 0);
			// Only as tall as its content.
			expect(box.height).toBeLessThan(500);
			await page.keyboard.press('Escape');
			await expect(dialog(page)).toHaveCount(0);
		}
	});
}

test('moves focus in, holds the page still, and gives focus back', async ({ page }) => {
	await visit(page, 'no-preference');
	await card(page).focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
	await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
	await page.keyboard.press('Escape');
	await expect(dialog(page)).toHaveCount(0);
	await expect(card(page)).toBeFocused();
	await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('a click outside closes it, but dragging out does not', async ({ page }) => {
	await visit(page, 'reduce');
	await card(page).click();
	await dialog(page).getByText('It started at nine').hover();
	await page.mouse.down();
	await page.mouse.move(8, 300);
	await page.mouse.up();
	await expect(dialog(page)).toHaveCount(1);
	await page.mouse.click(8, 300);
	await expect(dialog(page)).toHaveCount(0);
});

test('its own buttons can close it', async ({ page }) => {
	await visit(page, 'no-preference');
	await page.getByRole('button', { name: 'Eat the last biscuit' }).click();
	await dialog(page).getByRole('button', { name: 'Eat it' }).click();
	await expect(dialog(page)).toHaveCount(0);
	await expect(page.getByText('It was delicious. It was you.')).toBeVisible();
});

test('opening and closing quickly leaves nothing behind', async ({ page }) => {
	await visit(page, 'no-preference');
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await card(page).focus();
	for (let i = 0; i < 10; i++) {
		await page.keyboard.press('Enter');
		await page.waitForTimeout(i * 15);
		await page.keyboard.press('Escape');
		await page.waitForTimeout(i * 15);
	}
	await page.waitForTimeout(700);
	if (await dialog(page).count()) await page.keyboard.press('Escape');
	await expect(dialog(page)).toHaveCount(0);
	await still(page);
	expect(errors).toEqual([]);
});

test('works without View Transitions, and without movement', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(document, 'startViewTransition', { value: undefined });
	});
	await visit(page, 'no-preference');
	await card(page).click();
	await expect(dialog(page)).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(dialog(page)).toHaveCount(0);
});

test('does not move with reduced motion on', async ({ page }) => {
	await visit(page, 'reduce');
	expect(await watchMorph(page, '.md-door')).toBeNull();
	await expect(dialog(page)).toHaveCount(1);
});

test('follows the page, section and system theme', async ({ page }) => {
	await visit(page, 'reduce');
	await card(page).click();
	const colour = () => dialog(page).evaluate((el) => getComputedStyle(el).backgroundColor);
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

test.describe('in a row that scrolls', () => {
	const row = (page: Page) => page.locator('.md-shelf');
	const third = (page: Page) => page.locator('.md-exhibit').nth(2);

	test('it goes back to where the card is now, even if the row has moved', async ({ page }) => {
		await visit(page, 'no-preference');
		await row(page).scrollIntoViewIfNeeded();
		await third(page).evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
		const before = await boxOf(third(page));
		// Move the row while the card is growing, as a hard flick would.
		await third(page).evaluate((el: HTMLElement) => el.click());
		await page.waitForTimeout(100);
		const oneCard = 208;
		await row(page).evaluate((el, by) => el.scrollBy({ left: el.scrollLeft >= by ? -by : by, behavior: 'instant' }), oneCard);
		await still(page);
			await expect(dialog(page)).toHaveCount(1);

		const closing = (await watchMorph(page, 'dialog[open] .tfe-dialog-close'))!;
		await expect(dialog(page)).toHaveCount(0);
		const after = await boxOf(third(page));
		expect(Math.abs(after[0] - before[0])).toBeGreaterThan(100);
		expectClose(closing.to, after);
	});

	test('Tab brings each card into view, and closing gives the focus back', async ({ page, browserName }) => {
		await visit(page, 'reduce');
		const last = page.locator('.md-exhibit').last();
		await page.locator('.md-exhibit').first().focus();
		// Safari only stops at buttons if Option is held too.
		for (let i = 1; i < 6; i++) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
		await expect(last).toBeFocused();
		await expect(last).toBeInViewport({ ratio: 0.99 });
		await page.keyboard.press('Enter');
		await expect(dialog(page)).toContainText('forty minutes of snooker');
		await page.keyboard.press('Escape');
		await expect(last).toBeFocused();
		await expect(last).toBeInViewport({ ratio: 0.99 });
	});
});

test('opened before our JavaScript arrives, it stays open, and still closes', async ({ page }) => {
	let arrive = () => {};
	const arrived = new Promise<void>((resolve) => (arrive = resolve));
	await page.route((url) => /\.(js|mjs|ts|svelte)$|\/@|node_modules|\.svelte-kit/.test(url.pathname), async (route) => {
		await arrived;
		await route.continue();
	});
	await page.goto('/morphingdialog', { waitUntil: 'commit' });
	await card(page).click();
	await expect(dialog(page)).toContainText('A very small party');

	arrive();
	await page.waitForLoadState('networkidle');
	await expect(dialog(page)).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(dialog(page)).toHaveCount(0);
	// Now it's ours, so it moves.
	await still(page);
	expect(await watchMorph(page, '.md-door')).not.toBeNull();
});

test('there’s a door behind the door, and only the one you press moves', async ({ page }) => {
	await visit(page, 'no-preference');
	const doors = page.locator('.md-street > .md-door');
	await doors.last().focus(); // Safari doesn't focus a button that's clicked.
	await page.keyboard.press('Enter');
	await expect(dialog(page)).toHaveCount(1);
	await still(page);
	for (const [number, words] of [['4½', 'We did ask nicely.'], ['4¾', 'It would like some privacy.']]) {
		await page.getByRole('button', { name: `Number ${number}` }).click();
		expect(await page.locator('[style*="view-transition-name"]').count()).toBeLessThanOrEqual(1);
		await expect(dialog(page).last()).toContainText(words);
		// The words round the button are bigger, and in the middle. In here they aren't.
		await expect(dialog(page).last()).toHaveCSS('font-size', '16px');
		await still(page);
	}
	for (const left of [2, 1, 0]) {
		await page.keyboard.press('Escape');
		await expect(dialog(page)).toHaveCount(left);
		await still(page);
	}
	await expect(doors.last()).toBeFocused();
});

test('it opens from places that start hidden', async ({ page }) => {
	await visit(page, 'no-preference');
	const street = page.locator('.md-street');
	const opensAndCloses = async () => {
		await card(page).click();
		await expect(dialog(page)).toHaveCount(1);
		await still(page);
		await page.keyboard.press('Escape');
		await expect(dialog(page)).toHaveCount(0);
		await still(page);
	};
	await street.evaluate((el) => (el.style.display = 'none')); // Such as a tab.
	await street.evaluate((el) => (el.style.display = ''));
	await opensAndCloses();
	await street.evaluate((el: HTMLElement) => {
		el.popover = 'manual';
		el.showPopover();
	});
	await opensAndCloses();
});

test('a card can be as wide as its space', async ({ page }) => {
	await visit(page, 'reduce');
	const exhibit = page.locator('.md-exhibit').first();
	await exhibit.evaluate((el) => {
		el.style.width = '100%';
		el.parentElement!.style.width = '280px';
	});
	expect((await exhibit.boundingBox())!.width).toBe(280);
});

test('high contrast shows its edge', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', 'Only Chromium can pretend.');
	await visit(page, 'reduce');
	await page.emulateMedia({ forcedColors: 'active' });
	await card(page).click();
	await expect(dialog(page)).toHaveCSS('border-top-width', '1px');
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('it opens, and its button closes it', async ({ page }) => {
		await page.goto('/morphingdialog');
		await card(page).click();
		await expect(dialog(page)).toContainText('A very small party');
		await dialog(page).getByRole('button', { name: 'Close' }).click();
		await expect(dialog(page)).toHaveCount(0);
	});
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
	test(`holding Enter opens it once, or closes it once, with motion: ${reducedMotion}`, async ({ page }) => {
		await visit(page, reducedMotion);
		await page.evaluate(() => {
			const seen: boolean[] = [];
			const door = document.querySelector<HTMLDialogElement>('dialog.morphing-dialog')!;
			new MutationObserver(() => seen.push(door.open)).observe(door, { attributeFilter: ['open'] });
			Object.assign(window, { seen });
		});
		await card(page).focus();
		await hold(page);
		expect(await page.evaluate(() => (window as unknown as { seen: boolean[] }).seen)).toEqual([true]);
		// Now the keyboard's on the ×, and holding it closes it once.
		await hold(page);
		expect(await page.evaluate(() => (window as unknown as { seen: boolean[] }).seen)).toEqual([true, false]);
	});
}

test('opened from a button of your own, holding Enter on the × closes it once', async ({ page }) => {
	await visit(page, 'reduce');
	await page.evaluate(() => {
		const mine = document.createElement('button');
		mine.textContent = 'My own button';
		mine.onclick = () => document.querySelector<HTMLElement>('.md-red')!.click();
		document.querySelector('.md-street')!.before(mine);
	});
	const mine = page.getByRole('button', { name: 'My own button' });
	for (const presses of [4, 5]) {
		await mine.focus();
		await page.keyboard.press('Enter');
		await expect(dialog(page)).toHaveCount(1);
		await hold(page, presses);
		await expect(dialog(page)).toHaveCount(0);
		await expect(mine).toBeFocused();
	}
});

test('holding Enter to open it doesn’t write empty lines inside, but you can still write your own', async ({ page }) => {
	await visit(page, 'reduce');
	await page.evaluate(() => {
		const letter = document.createElement('textarea');
		letter.autofocus = true;
		document.querySelector('dialog.morphing-dialog .words')!.append(letter);
	});
	const letter = dialog(page).locator('textarea');
	await card(page).focus();
	await hold(page, 5);
	await expect(letter).toBeFocused();
	await expect(letter).toHaveValue('');
	await hold(page, 5);
	await expect(letter).toHaveValue('\n'.repeat(5));
});

test('holding Enter on a door inside a door opens or closes only that one', async ({ page }) => {
	await visit(page, 'reduce');
	await page.locator('.md-street > .md-door').last().focus();
	await page.keyboard.press('Enter');
	await expect(dialog(page)).toHaveCount(1);
	for (const presses of [6, 7]) {
		await page.getByRole('button', { name: 'Number 4½' }).focus();
		await hold(page, presses);
		await expect(dialog(page)).toHaveCount(2);
		await hold(page, presses); // Now the keyboard's on its ×.
		await expect(dialog(page)).toHaveCount(1);
		await expect(page.getByRole('button', { name: 'Number 4½' })).toBeFocused();
	}
});

test('the rooms and the museum are photographs, and nothing is an emoji', async ({ page }) => {
	await visit(page, 'reduce');
	await expect(page.locator('.md-plinth img')).toHaveCount(6);
	await card(page).click();
	const room = dialog(page).locator('.md-room img');
	await expect.poll(() => room.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	expect(await page.locator('.md-demo').textContent()).not.toMatch(/\p{Extended_Pictographic}/u);
});

for (const [width, widest, shortest] of [[1100, 1.8, 250], [320, 1.8, 200]] as const) {
	test(`the photograph has a frame that shows most of it at ${width}px`, async ({ page }) => {
		await visit(page, 'reduce');
		await page.setViewportSize({ width, height: 800 });
		await page.locator('.md-exhibit').first().click();
		const frame = (await dialog(page).locator('.md-room').boundingBox())!;
		expect(frame.width / frame.height).toBeLessThanOrEqual(widest);
		expect(frame.height).toBeGreaterThanOrEqual(shortest);
		const card = (await dialog(page).boundingBox())!;
		expect(frame.x + frame.width).toBeLessThanOrEqual(card.x + card.width - 8);
		const picture = (await dialog(page).locator('.md-room img').boundingBox())!;
		expect(picture.height).toBeLessThanOrEqual(frame.height);
		// Whole, so the good scissors keep their points.
		await expect(dialog(page).locator('.md-room img')).toHaveCSS('object-fit', 'contain');
	});
}
