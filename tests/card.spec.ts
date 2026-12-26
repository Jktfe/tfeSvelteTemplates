import { expect, test, type Locator, type Page } from '@playwright/test';

const card = (page: Page, heading: string) => page.locator('.cd-window > *', { has: page.getByRole('heading', { name: heading, exact: true }) });

/** Presses a place in something, as a person would, whatever happens to be on top there. */
async function pressIn(page: Page, target: Locator, x = 0.5, y = 0.5) {
	await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
	const box = (await target.boundingBox())!;
	await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
}

test.beforeEach(({ page }) => page.goto('/card', { waitUntil: 'networkidle' }));

test('pressing the words or the picture opens the card', async ({ page }) => {
	await pressIn(page, card(page, 'Piano, free').getByText('You carry.'));
	await expect(page).toHaveURL(/#cd-piano$/);
	await expect(page.getByText('The lift is also smaller than the piano.')).toBeVisible();
	await pressIn(page, card(page, 'Found: one tortoise').getByRole('img'));
	await expect(page).toHaveURL(/#cd-found$/);
});

test('a button works by itself, and the space beside it still opens the card', async ({ page }) => {
	const lost = card(page, 'Lost: one tortoise');
	await lost.getByRole('button', { name: 'Tear off our number (5 left)' }).click();
	await expect(lost.getByRole('button', { name: 'Tear off our number (4 left)' })).toBeVisible();
	expect(page.url()).not.toContain('#');
	await pressIn(page, lost, 0.95, 0.95);
	await expect(page).toHaveURL(/#cd-lost$/);
});

test('a link in the words works by itself', async ({ page }) => {
	const piano = card(page, 'Piano, free');
	await piano.getByText('You carry.').evaluate((el) => (el.innerHTML += ' <a href="#colin">Ring Colin</a>'));
	await piano.getByRole('link', { name: 'Ring Colin' }).click();
	await expect(page).toHaveURL(/#colin$/);
});

test('a button on the picture works by itself too, though it comes before the link', async ({ page }) => {
	const piano = card(page, 'Piano, free');
	await piano.locator('svg').evaluate((el) => {
		const heart = document.createElement('button');
		heart.textContent = 'Keep';
		heart.onclick = () => (heart.textContent = 'Kept');
		el.after(heart);
	});
	await piano.getByRole('button', { name: 'Keep' }).click();
	await expect(piano.getByRole('button', { name: 'Kept' })).toBeVisible();
	expect(page.url()).not.toContain('#');
});

test('a screen reader hears only the heading as the link', async ({ page }) => {
	await expect(page.locator('.cd-window').getByRole('link')).toHaveCount(3);
	await expect(page.getByRole('link', { name: 'Lost: one tortoise', exact: true })).toBeVisible();
});

test('without a link, it is only a box', async ({ page }) => {
	const parrots = card(page, 'No more adverts for parrots');
	await pressIn(page, parrots);
	expect(page.url()).not.toContain('#');
	expect(await parrots.evaluate((el) => getComputedStyle(el).cursor)).toBe('auto');
});

test('the keyboard gets a ring round the whole card, and Enter opens it', async ({ page }) => {
	const link = page.getByRole('link', { name: 'Piano, free' });
	// Tab from the button before it, so the browser knows it's a keyboard. Safari only Tabs to links if you ask it to.
	await card(page, 'Lost: one tortoise').getByRole('button').focus();
	await page.keyboard.press('Shift');
	await link.focus();
	const ring = await link.evaluate((el) => {
		const { outlineStyle, outlineWidth, width, height } = getComputedStyle(el, '::after');
		const box = el.closest('.cd-window > *')!.getBoundingClientRect();
		return { outlineStyle, outlineWidth, wide: Math.abs(parseFloat(width) - box.width), high: Math.abs(parseFloat(height) - box.height) };
	});
	expect(ring).toMatchObject({ outlineStyle: 'solid', outlineWidth: '3px' });
	expect(ring.wide).toBeLessThan(1);
	expect(ring.high).toBeLessThan(1);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/#cd-piano$/);
});

test('cards side by side match in height, and their buttons line up', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 900 });
	const [lost, piano] = await Promise.all(
		['Lost: one tortoise', 'Piano, free'].map(async (name) => ({
			box: (await card(page, name).boundingBox())!,
			button: (await card(page, name).getByRole('button').boundingBox())!
		}))
	);
	expect(lost.box.y).toBeCloseTo(piano.box.y, 0);
	expect(lost.box.height).toBeCloseTo(piano.box.height, 0);
	expect(lost.button.y + lost.button.height).toBeCloseTo(piano.button.y + piano.button.height, 0);
});

test('your own styles win over the card’s', async ({ page }) => {
	const now = await page.evaluate(() => {
		document.head.insertAdjacentHTML('afterbegin', '<style>.mine { margin-top: 30px; aspect-ratio: 1; position: absolute }</style>');
		const [picture, words, button] = ['svg', 'p', 'button'].map((what) => {
			const el = document.querySelector(`.cd-window ${what}`)!;
			el.classList.add('mine');
			return getComputedStyle(el);
		});
		return [picture.aspectRatio, words.marginTop, button.position];
	});
	expect(now).toEqual(['1 / 1', '30px', 'absolute']);
});

test('a site with its own .card, .picture, .words and .buttons changes nothing', async ({ page }) => {
	const shapes = () =>
		page.locator('.cd-window').evaluate((el) =>
			[...el.querySelectorAll('*')].map((one) => {
				const { width, height } = one.getBoundingClientRect();
				return `${one.tagName} ${Math.round(width)} by ${Math.round(height)}, ${getComputedStyle(one).color}`;
			})
		);
	const before = await shapes();
	await page.addStyleTag({ content: '.card, .picture, .words, .buttons { width: 80px; margin: 20px; line-height: 3; color: hotpink; float: left }' });
	expect(await shapes()).toEqual(before);
});

test('a button on the picture still works when the heading is a flex box', async ({ page }) => {
	const piano = card(page, 'Piano, free');
	await piano.getByRole('heading').evaluate((el) => (el.style.display = 'flex'));
	await piano.locator('svg').evaluate((el) => {
		const heart = document.createElement('button');
		heart.textContent = 'Keep';
		heart.style.cssText = 'position: absolute; top: 10px; left: 10px';
		el.after(heart);
	});
	const onTop = await piano.getByRole('button', { name: 'Keep' }).evaluate((el) => {
		el.scrollIntoView({ block: 'center' });
		const box = el.getBoundingClientRect();
		return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === el;
	});
	expect(onTop).toBe(true);
	await pressIn(page, piano.getByText('You carry.'));
	await expect(page).toHaveURL(/#cd-piano$/);
});

test('an img inside a picture tag is cropped like any other', async ({ page }) => {
	const [wide, high] = await card(page, 'Piano, free').locator('svg').evaluate(async (el) => {
		const picture = document.createElement('picture');
		const img = new Image(400, 700); // Tall, so it needs cropping.
		img.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="700"/>')}`;
		picture.append(img);
		el.replaceWith(picture);
		await img.decode();
		const box = picture.parentElement!.getBoundingClientRect();
		return [box.width, box.height];
	});
	expect(wide / high).toBeCloseTo(1.5, 1);
});

test('nothing inside pokes out over the rest of the page', async ({ page }) => {
	const button = card(page, 'Lost: one tortoise').getByRole('button');
	await button.evaluate((el) => el.scrollIntoView({ block: 'center' }));
	const onTop = await button.evaluate((el) => {
		// Somebody's own header, with the lowest z-index there is.
		const header = document.createElement('div');
		header.style.cssText = 'position: fixed; inset: 0; z-index: 0';
		document.querySelector('.cd-window')!.append(header);
		const box = el.getBoundingClientRect();
		return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === header;
	});
	expect(onTop).toBe(true);
});

test('a very long word breaks, and the page never gets wider', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.locator('.cd-window h4 a').first().evaluate((el) => (el.textContent = 'Tortoise'.repeat(12)));
	const over = await page.locator('.cd-window > *').first().evaluate((el) => [document.documentElement.scrollWidth - innerWidth, el.scrollWidth - el.clientWidth]);
	expect(Math.max(...over)).toBeLessThanOrEqual(1);
});

test('it opens without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/card');
	await page.getByRole('link', { name: 'Found: one tortoise' }).click();
	await expect(page.getByText('It came in, ate a lettuce')).toBeVisible();
	await context.close();
});
