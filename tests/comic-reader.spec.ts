import { expect, test, type Page } from '@playwright/test';

const comic = (page: Page) => page.getByRole('group', { name: 'The Night Off' });
const status = (page: Page) => comic(page).getByRole('status');

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
	await page.emulateMedia({ reducedMotion });
	await page.goto('/comicreader');
	// Wait until the buttons work, then go back to the whole page.
	await expect(async () => {
		await comic(page).getByRole('button', { name: 'Start reading' }).click({ timeout: 500 });
		await expect(status(page)).toHaveText('Panel 1 of 8', { timeout: 500 });
	}).toPass();
	await page.keyboard.press('Escape');
	await expect(status(page)).toHaveText('Whole page');
}

/** Where a panel sits in the window, as shares of the window's size. */
const view = (page: Page, index: number) =>
	comic(page).evaluate((el, i) => {
		const frame = el.querySelector('.tfe-comic-window')!.getBoundingClientRect();
		const box = el.querySelectorAll('figure')[i].getBoundingClientRect();
		return {
			left: (box.left - frame.left) / frame.width,
			right: (frame.right - box.right) / frame.width,
			top: (box.top - frame.top) / frame.height,
			bottom: (frame.bottom - box.bottom) / frame.height,
			fills: Math.max(box.width / frame.width, box.height / frame.height)
		};
	}, index);

test('the whole page fits in the window', async ({ page }) => {
	await open(page);
	for (let i = 0; i < 8; i++) {
		const { left, right, top, bottom } = await view(page, i);
		expect(Math.min(left, right, top, bottom), `panel ${i + 1}`).toBeGreaterThan(0);
	}
});

test('Next frames each panel in turn, then the whole page', async ({ page }) => {
	await open(page);
	for (let i = 0; i < 8; i++) {
		await comic(page).getByRole('button', { name: 'Next' }).click();
		await expect(status(page)).toHaveText(`Panel ${i + 1} of 8`);
		const { left, right, top, bottom, fills } = await view(page, i);
		expect(fills).toBeGreaterThan(0.9);
		expect(Math.min(left, right, top, bottom)).toBeGreaterThan(0);
		expect(left).toBeCloseTo(right, 1);
		expect(top).toBeCloseTo(bottom, 1);
	}
	await comic(page).getByRole('button', { name: 'Next' }).click();
	await expect(status(page)).toHaveText('Whole page');
});

test('arrow keys and tapping a panel work too', async ({ page }) => {
	await open(page);
	await comic(page).getByRole('button', { name: 'Back' }).focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(status(page)).toHaveText('Panel 2 of 8');
	await page.keyboard.press('ArrowLeft');
	await expect(status(page)).toHaveText('Panel 1 of 8');
	await page.keyboard.press('Escape');
	await comic(page).locator('figure').nth(3).click();
	await expect(status(page)).toHaveText('Panel 4 of 8');
});

test('stays on its panel when the window changes size', async ({ page }) => {
	await open(page);
	await comic(page).locator('figure').nth(2).click();
	await page.setViewportSize({ width: 340, height: 700 });
	await expect.poll(async () => {
		const { left, right } = await view(page, 2);
		return left > 0 && right > 0 && Math.abs(left - right) < 0.05;
	}).toBe(true);
});

test('the camera glides, unless motion is reduced', async ({ page }) => {
	const inBetween = () =>
		comic(page).evaluate(async (el) => {
			const sheet = el.querySelector('.tfe-comic-page')!;
			const seen = new Set<string>();
			(el.querySelector('[aria-label="Next"]') as HTMLElement).click();
			for (let i = 0; i < 20; i++) {
				await new Promise(requestAnimationFrame);
				seen.add(getComputedStyle(sheet).transform);
			}
			return seen.size;
		});
	await open(page, 'no-preference');
	await page.waitForTimeout(1000);
	expect(await inBetween()).toBeGreaterThan(5);
	await open(page, 'reduce');
	expect(await inBetween()).toBeLessThanOrEqual(2);
});

test('taking away the panel being read shows the whole page, unfaded', async ({ page }) => {
	await open(page);
	await comic(page).getByRole('button', { name: 'Back' }).click();
	await expect(status(page)).toHaveText('Panel 8 of 8');
	await comic(page).locator('figure').last().evaluate((el) => el.remove());
	await expect(status(page)).toHaveText('Whole page');
	await expect(comic(page).locator('[data-faded]')).toHaveCount(0);
	await comic(page).getByRole('button', { name: 'Back' }).click();
	await expect(status(page)).toHaveText('Panel 7 of 7');
});

test('every button fits a small screen with the text twice as big', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	for (const reading of [false, true]) {
		if (reading) await comic(page).getByRole('button', { name: 'Next' }).click();
		const outside = await comic(page).evaluate((el) => {
			const box = el.getBoundingClientRect();
			return [...el.querySelectorAll('.tfe-comic-controls > *')]
				.filter((item) => item.scrollWidth > item.clientWidth + 1 || item.getBoundingClientRect().left < box.left - 1 || item.getBoundingClientRect().right > box.right + 1)
				.map((item) => item.textContent);
		});
		expect(outside).toEqual([]);
	}
});

test('each panel has its picture, and its words are real words', async ({ page }) => {
	await open(page);
	const panels = comic(page).locator('figure');
	await expect(panels).toHaveCount(8);
	for (let i = 0; i < 8; i++) {
		const picture = panels.nth(i).getByRole('img');
		await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	}
	await expect(panels.first()).toContainText('Forty years, and not one night off.');
	await expect(panels.nth(5)).toContainText('The keeper: “Is it your night off too?”');
	await expect(panels.nth(6)).toContainText('The keeper: “Milk?”');
	await expect(panels.nth(6)).toContainText('The whale: “Krill, if you’ve got any.”');
});

test('on a phone, every panel’s words can be read, and none sit on each other', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await open(page);
	for (let i = 0; i < 8; i++) {
		await comic(page).getByRole('button', { name: 'Next' }).click();
		const faults = await comic(page).evaluate((el, i) => {
			const figure = el.querySelectorAll('figure')[i] as HTMLElement;
			const zoom = figure.getBoundingClientRect().width / figure.offsetWidth;
			const inside = figure.getBoundingClientRect();
			const words = [...figure.querySelectorAll('figcaption, p')] as HTMLElement[];
			const boxes = words.map((w) => w.getBoundingClientRect());
			const faults: string[] = [];
			words.forEach((w, n) => {
				const size = parseFloat(getComputedStyle(w).fontSize) * zoom;
				const b = boxes[n];
				if (size < 12) faults.push(`${w.textContent}: ${size.toFixed(1)}px`);
				if (b.left < inside.left - 1 || b.right > inside.right + 1 || b.top < inside.top - 1 || b.bottom > inside.bottom + 1) faults.push(`${w.textContent}: cut off`);
				if (boxes.some((o, m) => m > n && b.left < o.right && o.left < b.right && b.top < o.bottom && o.top < b.bottom)) faults.push(`${w.textContent}: overlaps`);
			});
			return words.length ? faults : ['no words'];
		}, i);
		expect(faults, `panel ${i + 1}`).toEqual([]);
	}
});

test('the whale speaks a little larger than the keeper', async ({ page }) => {
	await open(page);
	const size = (words: string) => comic(page).getByText(words).evaluate((el) => parseFloat(getComputedStyle(el.closest('p')!).fontSize));
	expect(await size('Krill, if you’ve got any.')).toBeGreaterThan(await size('“Milk?”'));
});

const frame = (page: Page) => comic(page).locator('.tfe-comic-window');
const next = (page: Page) => comic(page).getByRole('button', { name: 'Next' }).click();

test('the lights go down while reading, and come back for the whole page', async ({ page }) => {
	await open(page);
	const night = () => frame(page).evaluate((el) => getComputedStyle(el).backgroundColor);
	expect(await night()).toBe('rgb(251, 247, 238)');
	await next(page);
	expect(await night()).toBe('rgb(16, 21, 31)');
	await page.keyboard.press('Escape');
	expect(await night()).toBe('rgb(251, 247, 238)');
});

test('the window shrinks to fit a panel, and opens up again after', async ({ page }) => {
	await open(page);
	const whole = (await frame(page).boundingBox())!;
	for (const panel of [1, 2]) {
		await next(page);
		const box = (await frame(page).boundingBox())!;
		expect(box.width / box.height, `panel ${panel}`).toBeCloseTo(1.5, 1);
	}
	await page.keyboard.press('Escape');
	expect((await frame(page).boundingBox())!.height).toBeCloseTo(whole.height, 0);
});

test('a wide picture is never smaller when you stop to look at it', async ({ page }) => {
	await open(page);
	const whale = comic(page).locator('figure').nth(5);
	const before = (await whale.boundingBox())!.width;
	for (let i = 0; i < 6; i++) await next(page);
	expect((await whale.boundingBox())!.width).toBeGreaterThan(before);
});

test('the buttons stay put while the window changes under them', async ({ page }) => {
	await open(page);
	const button = comic(page).getByRole('button', { name: 'Next' });
	await button.scrollIntoViewIfNeeded();
	const where = () => button.evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
	const start = await where();
	for (let i = 0; i < 3; i++) {
		await next(page);
		expect(await where()).toBe(start);
	}
});

test('tapping a panel low on the page leaves it on screen', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 500 });
	await open(page);
	const last = comic(page).locator('figure').last();
	await last.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 150));
	await last.click();
	await expect(status(page)).toHaveText('Panel 8 of 8');
	await expect.poll(() => frame(page).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
});

test('Start reading brings the whole window on screen', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/comicreader', { waitUntil: 'networkidle' });
	await comic(page).getByRole('button', { name: 'Start reading' }).click();
	await expect(status(page)).toHaveText('Panel 1 of 8');
	await expect.poll(() => frame(page).evaluate((el) => el.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(0);
	expect(await frame(page).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
});

test('a swipe in the dark band above the first panel turns it', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await open(page);
	await next(page);
	await frame(page).scrollIntoViewIfNeeded();
	await frame(page).evaluate((el) => {
		const box = el.getBoundingClientRect();
		const at = (x: number) => ({ bubbles: true, pointerType: 'touch', clientX: x, clientY: box.top + 6 });
		const under = document.elementFromPoint(box.left + box.width * 0.8, box.top + 6)!;
		under.dispatchEvent(new PointerEvent('pointerdown', at(box.left + box.width * 0.8)));
		under.dispatchEvent(new PointerEvent('pointerup', at(box.left + box.width * 0.2)));
	});
	await expect(status(page)).toHaveText('Panel 2 of 8');
});

test('arrows with Alt, Ctrl or ⌘ are left to the browser', async ({ page }) => {
	await open(page);
	await comic(page).getByRole('button', { name: 'Back' }).focus();
	const left = await comic(page).evaluate((el) =>
		(['altKey', 'ctrlKey', 'metaKey'] as const).map((key) =>
			el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', [key]: true, bubbles: true, cancelable: true }))
		)
	);
	expect(left).toEqual([true, true, true]);
	await expect(status(page)).toHaveText('Whole page');
});

test('looks the same on a site with its own .page, .window and .comic', async ({ page }) => {
	await open(page);
	await next(page);
	const box = () => frame(page).evaluate((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height, el.firstElementChild!.getBoundingClientRect().width].map(Math.round));
	const before = await box();
	await page.addStyleTag({
		content: '.page { max-width: 300px } .window { position: fixed } .where, .reading { display: none } .comic { padding: 50px } .controls { float: left }'
	});
	expect(await box()).toEqual(before);
	await expect(comic(page).getByRole('button', { name: 'See whole page' })).toBeVisible();
});

test('on a phone held sideways, the whole picture and the buttons fit on screen', async ({ page }) => {
	await page.setViewportSize({ width: 844, height: 390 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/comicreader', { waitUntil: 'networkidle' });
	await comic(page).getByRole('button', { name: 'Start reading' }).click();
	for (const panel of [1, 2]) {
		if (panel > 1) await next(page);
		await expect(status(page)).toHaveText(`Panel ${panel} of 8`);
		await expect
			.poll(() =>
				comic(page).evaluate((el, i) => {
					const window_ = el.querySelector('.tfe-comic-window')!.getBoundingClientRect();
					const picture = el.querySelectorAll('figure')[i].getBoundingClientRect();
					const button = el.querySelector('[aria-label="Next"]')!.getBoundingClientRect();
					return window_.bottom <= innerHeight + 1 && picture.top >= window_.top && picture.bottom <= window_.bottom && button.top >= 0;
				}, panel - 1)
			)
			.toBe(true);
	}
});

test('a wide picture’s words are bigger on a laptop, and no bigger on a phone', async ({ page }) => {
	const size = () => comic(page).getByText('Forty years').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
	await page.setViewportSize({ width: 1200, height: 850 });
	await open(page);
	expect(await size()).toBeGreaterThanOrEqual(19);
	await page.setViewportSize({ width: 360, height: 740 });
	await expect.poll(size).toBeLessThanOrEqual(14);
});
