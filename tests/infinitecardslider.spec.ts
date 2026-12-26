import { expect, test, type Locator, type Page } from '@playwright/test';

const cards = (page: Page) => page.getByRole('group', { name: 'Postcards' });
const says = (slider: Locator) => slider.getByRole('status');

async function open(page: Page) {
	await page.goto('/infinitecardslider', { waitUntil: 'networkidle' });
	await centre(cards(page));
}

const centre = (slider: Locator) => slider.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

async function middle(slider: Locator) {
	const { x, y, width, height } = (await slider.locator('ul').boundingBox())!;
	return { x: x + width / 2, y: y + height / 2 };
}

async function drag(page: Page, by: number) {
	const { x, y } = await middle(cards(page));
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + by, y, { steps: 8 });
	await page.waitForTimeout(150); // Rest first, so it isn't a flick.
	await page.mouse.up();
}

/** The words on the card you can see in the middle. */
async function atFront(page: Page) {
	const { x, y } = await middle(cards(page));
	return page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('li')?.querySelector('h4')?.textContent, [x, y]);
}

test('the buttons move it, round past the first card', async ({ page }) => {
	await open(page);
	await cards(page).getByLabel('Previous card').click();
	await expect(says(cards(page))).toHaveText('9 of 9');
	await expect.poll(() => atFront(page)).toBe('The front gate');
	await cards(page).getByLabel('Next card').click();
	await expect.poll(() => atFront(page)).toBe('The house next door');
});

test('dragging moves it, and it settles on a card', async ({ page }) => {
	await open(page);
	await drag(page, -200);
	await expect(says(cards(page))).toHaveText('2 of 9');
	await expect.poll(() => atFront(page)).toBe('Round the back');
	const away = await cards(page).locator('li').evaluateAll((all) => all.map((card) => Number(card.style.getPropertyValue('--away'))));
	expect(away.every(Number.isInteger)).toBe(true);
});

test("grabbing it while it's still sliding doesn't make it jump", async ({ page }) => {
	await open(page);
	const { x, y } = await middle(cards(page));
	const second = cards(page).locator('li', { hasText: 'Round the back' });
	const left = () => second.evaluate((el) => el.getBoundingClientRect().left);
	// A slow slide, so there's time to catch it partway.
	await page.addStyleTag({ content: '.card-slider ul:not(.held) li { transition: transform 6s linear !important; }' });
	await cards(page).getByLabel('Next card').click();
	await page.waitForTimeout(700);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const before = await left();
	await page.mouse.move(x - 12, y);
	const after = await left();
	await page.mouse.up();
	expect(Math.abs(after - before)).toBeLessThan(60);
});

test('pressing a card at the side brings it to the front', async ({ page }) => {
	await open(page);
	const { x, y } = await middle(cards(page));
	const edge = (await cards(page).boundingBox())!;
	await page.mouse.click(Math.min(x + 200, edge.x + edge.width - 8), y);
	await expect(says(cards(page))).toHaveText('2 of 9');
});

test('a card slides into place, unless someone prefers less motion', async ({ page }) => {
	const between = () =>
		cards(page).evaluate(async (el) => {
			el.querySelector<HTMLElement>('[aria-label="Next card"]')!.click();
			const seen = new Set<string>();
			const card = el.querySelectorAll('li')[3];
			for (let i = 0; i < 12; i++) {
				await new Promise(requestAnimationFrame);
				seen.add(getComputedStyle(card).transform);
			}
			return seen.size;
		});
	await open(page);
	expect(await between()).toBeGreaterThan(3);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	expect(await between()).toBeLessThanOrEqual(2);
});

test('nothing sticks out of a small phone, even with large text', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await open(page);
	await page.addStyleTag({ content: 'html { font-size: 200%; }' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('cards stay inside their places, even with large text on a small phone', async ({ page }) => {
	for (const [width, size] of [[375, '100%'], [320, '200%']] as const) {
		await page.setViewportSize({ width, height: 640 });
		await open(page);
		await page.addStyleTag({ content: `html { font-size: ${size}; }` });
		const tooWide = await page.locator('.card-slider li').evaluateAll((all) =>
			all.flatMap((li) =>
				[li.firstElementChild as HTMLElement, ...li.querySelectorAll<HTMLElement>('article > *')]
					.filter((el) => el.offsetWidth > (el.parentElement as HTMLElement).clientWidth || el.scrollWidth > el.clientWidth)
					.map((el) => `${el.tagName} ${el.offsetWidth}, ${el.scrollWidth} in ${el.parentElement!.clientWidth}`)
			)
		);
		expect(tooWide).toEqual([]);
	}
});

test('without JavaScript, every card is in a row that scrolls', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	const page = await context.newPage();
	await page.goto('/infinitecardslider');
	const lefts = await cards(page).locator('li').evaluateAll((all) => all.map((card) => Math.round(card.getBoundingClientRect().left)));
	expect(new Set(lefts).size).toBe(9);
	// They can all be pressed too, in case there's a link on one.
	const dead = await page.locator('.card-slider li').evaluateAll((all) => all.filter((card) => getComputedStyle(card).pointerEvents === 'none').length);
	expect(dead).toBe(0);
	await context.close();
});

test('on the home page, links on cards work, but not after a drag', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const shelf = page.getByRole('group', { name: / shelf$/ }).first();
	await centre(shelf);
	const { x, y } = await middle(shelf);
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 180, y, { steps: 6 });
	await page.mouse.up();
	await page.waitForTimeout(800);
	expect(new URL(page.url()).pathname).toBe('/');
	await expect(says(shelf)).not.toHaveText(/^1 of/);

	await page.mouse.click(x, y);
	await expect.poll(() => new URL(page.url()).pathname).not.toBe('/');
});

test('on a right-to-left page, Next is still on the right, by the next card', async ({ page }) => {
	await open(page);
	await page.evaluate(() => (document.documentElement.dir = 'rtl'));
	const left = async (name: string) => (await cards(page).getByLabel(name).boundingBox())!.x;
	expect(await left('Next card')).toBeGreaterThan(await left('Previous card'));
});

test('it fills the space it is given in a flex row', async ({ page }) => {
	await open(page);
	const width = await cards(page).evaluate((slider) => {
		const row = document.createElement('div');
		row.style.cssText = 'display: flex; width: 300px';
		slider.replaceWith(row);
		row.append(slider);
		return slider.getBoundingClientRect().width;
	});
	expect(width).toBe(300);
});

test.describe('as a fan', () => {
	const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
	const front = (page: Page) => hand(page).locator('li[style*="--away: 0;"]');

	async function openHand(page: Page) {
		await page.goto('/infinitecardslider', { waitUntil: 'networkidle' });
		await centre(hand(page));
	}

	test('the front card stays under your finger', async ({ page }) => {
		await openHand(page);
		const card = await front(page).elementHandle();
		const where = () => card!.evaluate((el) => el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2);
		const start = await where();
		const { x } = await middle(hand(page));
		const { y, height } = (await card!.boundingBox())!;
		await page.mouse.move(x, y + height / 2);
		await page.mouse.down();
		for (const by of [30, 96]) {
			await page.mouse.move(x + by, y + height / 2, { steps: 6 });
			expect(Math.abs((await where()) - start - by)).toBeLessThan(4);
		}
		await page.mouse.up();
	});

	test('no corner is cut off, even on a very tall card', async ({ page }) => {
		for (const [width, extra] of [[1280, '/* as it is */'], [320, '/* as it is */'], [1280, '.playing-card { min-height: 45rem !important; }']] as const) {
			await page.setViewportSize({ width, height: 900 });
			await openHand(page);
			await page.addStyleTag({ content: extra });
			const over = await hand(page).locator('ul').evaluate((ul) => {
				const box = ul.getBoundingClientRect();
				const seen = [...ul.children].filter((li) => Number(getComputedStyle(li).opacity) > 0).map((li) => li.getBoundingClientRect());
				return { cards: seen.length, above: box.top - Math.min(...seen.map((r) => r.top)), below: Math.max(...seen.map((r) => r.bottom)) - box.bottom };
			});
			expect(over.cards).toBe(5);
			expect(over.above).toBeLessThanOrEqual(0);
			expect(over.below).toBeLessThanOrEqual(0);
		}
	});

	test('Tab brings each card to the front, even one that was out of sight', async ({ page, browserName }) => {
		await openHand(page);
		await page.emulateMedia({ reducedMotion: 'reduce' });
		// Give every card a link, and any that are drawn afresh as they go round.
		await hand(page).locator('ul').evaluate((ul) => {
			const addLinks = () => ul.querySelectorAll('article:not(:has(a))').forEach((card) => card.insertAdjacentHTML('beforeend', '<a href="#rules">Rules</a>'));
			addLinks();
			new MutationObserver(addLinks).observe(ul, { childList: true });
		});
		await hand(page).locator('a').first().focus();
		const names: (string | null | undefined)[] = [];
		for (let i = 0; i < 9; i++) {
			await expect(front(page).locator('a')).toBeFocused();
			await expect(front(page)).toHaveCSS('opacity', '1');
			names.push(await front(page).locator('h4').textContent());
			if (i < 8) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
		}
		expect(new Set(names).size).toBe(9);
	});

	test('pressing the empty space beside it does nothing', async ({ page }) => {
		await openHand(page);
		const canBePressed = await hand(page).locator('li').evaluateAll((all) =>
			all.filter((li) => Number(getComputedStyle(li).opacity) === 0 && getComputedStyle(li).pointerEvents !== 'none').length
		);
		expect(canBePressed).toBe(0);
	});

	test('without JavaScript, it is a row that scrolls', async ({ browser, baseURL }) => {
		const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
		const page = await context.newPage();
		await page.goto('/infinitecardslider');
		const tops = await hand(page).locator('li').evaluateAll((all) => all.map((card) => Math.round(card.getBoundingClientRect().top)));
		expect(new Set(tops).size).toBe(1);
		await context.close();
	});
});
