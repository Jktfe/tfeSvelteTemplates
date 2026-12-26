import { expect, test } from '@playwright/test';

// The look: photographs or line drawings, never emoji.
for (const [route, demo, photographs, drawings] of [
	['/equalizerbars', '.demo', 3, 0],
	['/worddrop', '.wd', 3, 0],
	['/clickspark', '.demo', 0, 4]
] as const) {
	test(`${route} draws its own pictures`, async ({ page }) => {
		await page.goto(route, { waitUntil: 'networkidle' });
		const stage = page.locator(demo).first();
		await expect(stage.locator('img')).toHaveCount(photographs);
		for (const picture of await stage.locator('img').all()) {
			await picture.scrollIntoViewIfNeeded();
			await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
		}
		await expect(stage.locator('svg.drawing')).toHaveCount(drawings);
		expect(await stage.textContent()).not.toMatch(/\p{Extended_Pictographic}/u);
	});
}

test('on a small phone the band stays on its stage', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/equalizerbars', { waitUntil: 'networkidle' });
	const stage = (await page.locator('.stage').boundingBox())!;
	for (const player of await page.locator('.band img').all()) {
		const box = (await player.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(stage.x);
		expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
	}
});

test('on a small phone the cat is still the biggest thing on the shelf', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	const [books, cat, mug] = await page.locator('.wd-shelf img').evaluateAll((all) => all.map((img) => img.getBoundingClientRect().width));
	expect(cat).toBeGreaterThan(books);
	expect(cat).toBeGreaterThan(mug);
	const room = (await page.locator('.wd-room').boundingBox())!;
	for (const picture of await page.locator('.wd-shelf img').all()) {
		const box = (await picture.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(room.x + 8);
		expect(box.x + box.width).toBeLessThanOrEqual(room.x + room.width - 8);
	}
});

test('the excuses are about what is on the shelf', async ({ page }) => {
	await page.goto('/worddrop', { waitUntil: 'networkidle' });
	const cat = page.getByRole('button', { name: /cat/ });
	await cat.click();
	await cat.click();
	await expect(page.getByRole('heading', { name: 'Mugs can’t fly. I checked' })).toBeVisible();
});

test('the example to copy from ClickSpark has no emoji either', async ({ page }) => {
	await page.goto('/clickspark', { waitUntil: 'networkidle' });
	const example = page.locator('pre').filter({ hasText: 'Hit the rock' }).first();
	await expect(example).toContainText('<ClickSpark');
	await expect(example).not.toContainText(/\p{Extended_Pictographic}/u);
});

test('every spark can be seen on a light page and a dark one', async ({ page }) => {
	await page.goto('/clickspark', { waitUntil: 'networkidle' });
	const light = (rgb: number[]) => {
		const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	// The site's two page colours.
	const pages = [light([245, 245, 245]), light([24, 25, 28])];
	for (const name of ['A bell', 'A fish', 'A cactus']) {
		await page.getByRole('button', { name }).click();
		const colour = await page.locator('.burst').last().evaluate((el) => getComputedStyle(el).color);
		const spark = light(colour.match(/\d+/g)!.slice(0, 3).map(Number));
		for (const back of pages) expect((Math.max(spark, back) + 0.05) / (Math.min(spark, back) + 0.05), name).toBeGreaterThanOrEqual(3);
		await expect(page.locator('.burst')).toHaveCount(0);
	}
});

test('the shop window shows a photographed tortoise and a drawn piano', async ({ page }) => {
	await page.goto('/card', { waitUntil: 'networkidle' });
	const window = page.locator('.cd-window');
	await expect(window.locator('img')).toHaveCount(2);
	for (const picture of await window.locator('img').all()) {
		await picture.scrollIntoViewIfNeeded();
		await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	}
	await expect(window.locator('svg.cd-drawing')).toHaveCount(1);
});

test('the biscuit shop has three photographs on its counter', async ({ page }) => {
	await page.goto('/cookiebanner', { waitUntil: 'networkidle' });
	await expect(page.locator('.biscuits img')).toHaveCount(3);
	// None of the three is a biscuit, so the shop had better say so.
	await expect(page.locator('.demo-canvas .tag')).toHaveText('Baked this morning. The biscuits went first.');
	for (const picture of await page.locator('.biscuits img').all()) {
		await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	}
});

test('the cookie question does not cover the counter on a wide screen', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 900 });
	await page.goto('/cookiebanner', { waitUntil: 'networkidle' });
	const banner = page.locator('.demo-canvas .tfe-cookies');
	await expect(banner).toBeVisible();
	const counter = (await page.locator('.biscuits').boundingBox())!;
	expect(counter.y + counter.height).toBeLessThanOrEqual((await banner.boundingBox())!.y);
});

test('the thing you paint is a photograph, with the paint laid into it', async ({ page }) => {
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	await expect(page.locator('.room image').first()).toHaveAttribute('href', /door\.webp$/);
	for (const part of ['.door path', '.frame path', '.wall path']) {
		await expect(page.locator(part)).toHaveCSS('mix-blend-mode', 'multiply');
	}
	await page.getByRole('button', { name: 'The wall' }).click();
	await page.getByRole('button', { name: 'Select colour #d9b45b' }).click();
	await expect(page.locator('.wall path')).toHaveAttribute('fill', '#d9b45b');
});

test('on a short phone the door stays in sight while you choose a swatch', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await page.goto('/colorpicker', { waitUntil: 'networkidle' });
	const last = page.locator('.cp-demo-stage').getByRole('button', { name: /^Select colour/ }).last();
	await last.evaluate((button) => button.scrollIntoView({ block: 'end', behavior: 'instant' }));
	// The part of the door that is on screen and not under the site's bar.
	const seen = await page.locator('.door path').evaluate((door) => {
		const box = door.getBoundingClientRect();
		let shown = 0;
		for (let step = 0; step < 20; step++) {
			const top = document.elementFromPoint(box.left + box.width * 0.2, box.top + (box.height * (step + 0.5)) / 20);
			if (top?.closest('.room svg')) shown++;
		}
		return shown / 20;
	});
	expect(seen).toBeGreaterThanOrEqual(0.9);
	await expect(last).toBeInViewport({ ratio: 0.95 });
});

test('before and after are photographs, and both of each pair are the same shape', async ({ page }) => {
	await page.goto('/beforeafter', { waitUntil: 'networkidle' });
	const pairs = page.locator('.before-after');
	await expect(pairs).toHaveCount(3);
	for (const pair of await pairs.all()) {
		await pair.scrollIntoViewIfNeeded();
		const images = await pair.locator('img').evaluateAll((all: HTMLImageElement[]) => all.map((img) => ({ src: img.getAttribute('src')!, shape: img.naturalWidth / img.naturalHeight })));
		for (const image of images) expect(image.src).toMatch(/\/img\/photos\/[a-z-]+\.webp$/);
		expect(images[0].shape).toBeCloseTo(images[1].shape, 2);
	}
});

test('the tiptoe garden is ink and gold, and the purr comes with its cat', async ({ page }) => {
	await page.goto('/tiptoe', { waitUntil: 'networkidle' });
	await expect(page.locator('.garden')).toHaveCSS('background-color', 'rgb(16, 21, 31)');
	const cat = page.locator('.purring img');
	await cat.scrollIntoViewIfNeeded();
	await expect(cat).toHaveAttribute('src', /cat\.webp$/);
	await expect.poll(() => cat.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('on a small phone the knock and the purr each stay on one line', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/tiptoe', { waitUntil: 'networkidle' });
	for (const line of ['.crowd', '.cat']) {
		const tops = await page.locator(`${line} .word`).evaluateAll((words: HTMLElement[]) => words.map((word) => word.offsetTop));
		expect(new Set(tops).size, line).toBe(1);
		const spills = await page.locator(line).evaluate((el) => el.scrollWidth - el.clientWidth);
		expect(spills, line).toBeLessThanOrEqual(0);
	}
});

for (const route of ['bentogrid', 'masonrygrid', 'expandingcard', 'editor', 'negativedevelop', 'audioplayer']) {
	test(`${route} shows photographs, with no emoji and none of the old flat drawings`, async ({ page }) => {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		expect(await demo.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
		const sources = await demo.locator('img').evaluateAll((all) => all.map((img) => img.getAttribute('src')!));
		expect(sources.length).toBeGreaterThan(0);
		for (const src of sources) expect(src).toMatch(/\/img\/(photos|cardstack)\/.+\.webp$/);
	});
}

test('the editor’s cards and their buttons fit a narrow phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/editor', { waitUntil: 'networkidle' });
	const edge = (await page.locator('.ed-demo').boundingBox())!;
	for (const part of await page.locator('.ed-card .tfe-expanding-card, .ed-action').all()) {
		const box = (await part.boundingBox())!;
		expect(box.x + box.width).toBeLessThanOrEqual(edge.x + edge.width + 1);
	}
});

test('the card wall’s rows are as tall as their tiles', async ({ page }) => {
	await page.goto('/cardwall', { waitUntil: 'networkidle' });
	for (const row of await page.locator('.cw-row').all()) {
		const short = await row.evaluate((el) => el.querySelector<HTMLElement>('.cw-tile')!.offsetHeight - (el as HTMLElement).offsetHeight);
		expect(short).toBeLessThanOrEqual(0);
	}
});
