import { expect, test, type Locator, type Page } from '@playwright/test';

const sunday = (page: Page) => page.getByRole('group', { name: 'Where did Sunday go?' });
const box = (page: Page, name: string) => sunday(page).getByRole('button', { name: new RegExp('^' + name) });

async function open(page: Page, width: number) {
	await page.setViewportSize({ width, height: 900 });
	await page.goto('/sankey', { waitUntil: 'networkidle' });
}
async function openEverything(page: Page) {
	for (const name of ['On my phone', 'Round the house']) await box(page, name).click();
	await expect(sunday(page).locator('.name', { hasText: 'Looking for my glasses' })).toBeVisible();
}
/** Waits until nothing is sliding. */
const settled = (page: Page) =>
	expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSTransition).length)).toBe(0);

/** Any two names that touch. */
const collisions = (diagram: Locator) =>
	diagram.evaluate((el) => {
		const names = [...el.querySelectorAll('.words')].map((words) => ({ words: words.textContent, box: words.getBoundingClientRect() }));
		return names.flatMap((a, i) =>
			names
				.slice(i + 1)
				.filter((b) => a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom)
				.map((b) => `${a.words} / ${b.words}`)
		);
	});

test('with room, it’s a diagram, and no two names touch however much is open', async ({ page }) => {
	await open(page, 1280);
	await expect(sunday(page).locator('svg')).toBeVisible();
	await settled(page);
	expect(await collisions(sunday(page))).toEqual([]);
	await openEverything(page);
	await settled(page);
	expect(await collisions(sunday(page))).toEqual([]);

	const left = async (name: string) => (await sunday(page).locator('.name', { hasText: name }).boundingBox())!.x;
	expect(await left('Sunday')).toBeLessThan(await left('On my phone'));
	expect(await left('On my phone')).toBeLessThan(await left('Videos of dogs'));
	expect(await left('Videos of dogs')).toBeLessThan(await left('Worth it'));
});

for (const colorScheme of ['light', 'dark'] as const) {
	test(`names are easy to read over the bands in the ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme });
		await open(page, 1280);
		const worst = await sunday(page).evaluate((el) => {
			const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
			const paint = (...colours: string[]) => {
				pen.clearRect(0, 0, 1, 1);
				for (const colour of colours) {
					pen.fillStyle = colour;
					pen.fillRect(0, 0, 1, 1);
				}
				const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			const words = getComputedStyle(el.querySelector('.words')!);
			const ink = paint(words.color);
			// As if the bands were solid, which is harder to read than they really are.
			return Math.min(
				...[...el.querySelectorAll('path')].map((band) => {
					const behind = paint(getComputedStyle(band).fill, words.backgroundColor);
					return (Math.max(ink, behind) + 0.05) / (Math.min(ink, behind) + 0.05);
				})
			);
		});
		expect(worst).toBeGreaterThan(4.5);
	});
}

test('on a phone it’s a list that says where everything went', async ({ page }) => {
	await open(page, 320);
	await expect(sunday(page).locator('svg')).toBeHidden();
	await expect(sunday(page).getByText('No idea 3h 20m')).toBeVisible(); // From tidying the desk.
	const phone = box(page, 'On my phone');
	if (test.info().project.use.hasTouch) await phone.tap();
	else await phone.click();
	await expect(sunday(page).locator('.name', { hasText: 'Videos of dogs' })).toBeVisible();
	expect((await phone.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	expect(await collisions(sunday(page))).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the keyboard opens a box, and it’s still open when the page gets wider', async ({ page }) => {
	await open(page, 320);
	const phone = box(page, 'On my phone');
	await phone.focus();
	await page.keyboard.press('Enter');
	await expect(phone).toHaveAttribute('aria-expanded', 'true');
	await expect(phone).toBeFocused();
	await page.setViewportSize({ width: 1280, height: 900 });
	await expect(sunday(page).locator('svg')).toBeVisible();
	await expect(phone).toBeFocused();
	await expect(sunday(page).locator('.name', { hasText: 'Videos of dogs' })).toBeVisible();
	await page.keyboard.press('Space');
	await expect(phone).toHaveAttribute('aria-expanded', 'false');
});

test('each band starts and ends at its own boxes', async ({ page }) => {
	await open(page, 1280);
	await openEverything(page);
	await settled(page);
	const gaps = await sunday(page).evaluate((el) => {
		const blocks = new Map(
			[...el.querySelectorAll<HTMLElement>('.name')].map((name) => {
				const { top, height, left } = name.getBoundingClientRect();
				const size = parseFloat(getComputedStyle(name, '::before').height);
				return [name.querySelector('.label')!.textContent, { left, top: top + (height - size) / 2, bottom: top + (height + size) / 2 }];
			})
		);
		return [...el.querySelectorAll('path')].flatMap((band) => {
			const [from, to] = band.textContent!.split(':')[0].split(' to ').map((name) => blocks.get(name)!);
			const { left, right, top, bottom } = band.getBoundingClientRect();
			return [Math.abs(left - from.left), Math.abs(right - to.left), Math.min(from.top, to.top) - top, bottom - Math.max(from.bottom, to.bottom)];
		});
	});
	expect(Math.max(...gaps)).toBeLessThan(1.5);
});

test('it’s all there, and the same height, before any script runs', async ({ browser }) => {
	const heights = [];
	for (const javaScriptEnabled of [false, true]) {
		const page = await browser.newPage({ javaScriptEnabled, viewport: { width: 1280, height: 900 }, baseURL: test.info().project.use.baseURL });
		await page.goto('/sankey', { waitUntil: 'networkidle' });
		await expect(sunday(page).locator('.name', { hasText: 'My novel' })).toBeVisible();
		heights.push((await sunday(page).boundingBox())!.height);
		await page.close();
	}
	expect(heights[0]).toBe(heights[1]);
});

test('nothing slides for people who’ve asked for less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page, 1280);
	await box(page, 'On my phone').click();
	expect(await sunday(page).evaluate((el) => document.getAnimations().filter((a) => el.contains((a.effect as KeyframeEffect).target)).length)).toBe(0);
});

test('names still fit when the text is twice the size', async ({ page }) => {
	for (const width of [320, 1280]) {
		await open(page, width);
		await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
		await openEverything(page);
		await settled(page);
		expect(await collisions(sunday(page))).toEqual([]);
		expect(await sunday(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
	}
});

// An iPad on its side is 1,180 wide, and our page's side column takes some of that.
for (const width of [1110, 1180, 1440]) {
	test(`at ${width}px, both are diagrams, with whole words and backgrounds that fit them`, async ({ page }) => {
		await open(page, width);
		await openEverything(page);
		await page.getByRole('button', { name: /^The children/ }).click();
		await settled(page);
		for (const diagram of await page.locator('.sankey').all()) {
			await expect(diagram.locator('svg')).toBeVisible();
			expect(await collisions(diagram)).toEqual([]);
			const wrong = await diagram.evaluate((el) =>
				[...el.querySelectorAll('.words')].flatMap((words) => {
					const range = document.createRange();
					const label = words.querySelector('.label')!.firstChild as Text;
					const broken = [...label.data.matchAll(/\S+/g)].filter((word) => {
						range.setStart(label, word.index);
						range.setEnd(label, word.index + word[0].length);
						return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
					});
					// The background is as wide as the longest line, and no wider than its padding needs.
					range.selectNodeContents(words);
					const spare = words.getBoundingClientRect().width - range.getBoundingClientRect().width;
					const split = words.querySelector('.total')!.getClientRects().length > 1;
					return broken.length || spare > 10 || split ? [words.textContent] : [];
				})
			);
			expect(wrong).toEqual([]);
		}
	});
}

test('a light section on a dark page stays light, and its lists are always lists', async ({ page }) => {
	await open(page, 1280);
	const ink = await sunday(page).evaluate((el) => {
		document.documentElement.dataset.theme = 'dark';
		el.parentElement!.dataset.theme = 'light';
		return getComputedStyle(el).color;
	});
	expect(ink).toBe('rgb(31, 41, 55)');
	// Safari forgets that it's a list when the bullets go, unless it's told.
	await expect(sunday(page).locator('ul:not([role="list"])')).toHaveCount(0);
});
