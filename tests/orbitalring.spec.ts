import { expect, test, type Locator } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/orbitalring', { waitUntil: 'networkidle' });
});

const ringNamed = (page: import('@playwright/test').Page) =>
	page.locator('.orbital-fit').filter({ has: page.getByRole('list', { name: 'Things on my mind' }) });

const moves = (part: Locator) =>
	part.evaluate(async (el) => {
		const before = el.getBoundingClientRect();
		await new Promise((done) => setTimeout(done, 300));
		const after = el.getBoundingClientRect();
		return Math.hypot(after.x - before.x, after.y - before.y);
	});

test('items go round a circle, evenly spaced and the right way up', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload({ waitUntil: 'networkidle' }); // Or it would hold wherever it had got to.
	const ring = ringNamed(page);
	const { angles, radii, tilts } = await ring.evaluate((el) => {
		const middle = el.querySelector('ul')!.getBoundingClientRect();
		const [x, y] = [middle.x + middle.width / 2, middle.y + middle.height / 2];
		const points = [...el.querySelectorAll('.orbital-ring__slot')].map((slot) => {
			const box = slot.getBoundingClientRect();
			const [dx, dy] = [box.x + box.width / 2 - x, box.y + box.height / 2 - y];
			// An arm turned one way and its item turned back the same amount add up to nothing.
			const turned = parseFloat(getComputedStyle(slot).rotate) + parseFloat(getComputedStyle(slot.parentElement!).rotate);
			return { angle: (Math.atan2(dx, -dy) * 180) / Math.PI, radius: Math.hypot(dx, dy), tilt: ((turned % 360) + 360) % 360 };
		});
		return { angles: points.map((p) => Math.round(p.angle + 360) % 360), radii: points.map((p) => Math.round(p.radius)), tilts: points.map((p) => Math.round(p.tilt) % 360) };
	});
	expect(angles).toEqual([0, 90, 180, 270]);
	expect(Math.max(...radii) - Math.min(...radii)).toBeLessThanOrEqual(2);
	expect(radii[0]).toBeGreaterThan(60);
	expect(tilts).toEqual([0, 0, 0, 0]);
});

test('a mouse or the keyboard on it holds it still', async ({ page, hasTouch }) => {
	const ring = ringNamed(page);
	const slot = ring.locator('.orbital-ring__slot').first();
	await ring.scrollIntoViewIfNeeded();
	await expect.poll(() => moves(slot)).toBeGreaterThan(0.3);
	await ring.getByRole('button', { name: 'Snooze' }).focus();
	await expect.poll(() => moves(slot)).toBe(0);
	await ring.getByRole('button', { name: 'Snooze' }).blur();
	await expect.poll(() => moves(slot)).toBeGreaterThan(0.3);
	if (hasTouch) return;
	await ring.locator('ul').hover({ position: { x: 20, y: 20 } });
	await expect.poll(() => moves(slot)).toBe(0);
});

test('it keeps its size, and stays round, in a flex row beside something tall', async ({ page }) => {
	const { width, height } = await ringNamed(page).evaluate((el) => {
		const row = document.createElement('div');
		row.style.cssText = 'display:flex;width:600px';
		const copy = el.cloneNode(true) as HTMLElement;
		const words = document.createElement('p');
		words.textContent = 'Beside it';
		words.style.height = '700px';
		row.append(copy, words);
		document.body.append(row);
		const box = copy.getBoundingClientRect();
		return { width: box.width, height: box.height };
	});
	expect(width).toBeGreaterThan(250);
	expect(Math.abs(width - height)).toBeLessThanOrEqual(1);
});

test('the page does not scroll sideways on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	expect(over).toBeLessThanOrEqual(1);
});

test('the middle stays clear of what goes round it on a small phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload({ waitUntil: 'networkidle' });
	const hits = await ringNamed(page).evaluate((el) => {
		const middle = el.querySelector('.center button')!.getBoundingClientRect();
		return [...el.querySelectorAll('.orbital-ring__slot > *')].filter((item) => {
			const box = item.getBoundingClientRect();
			return box.left < middle.right && box.right > middle.left && box.top < middle.bottom && box.bottom > middle.top;
		}).map((item) => item.textContent);
	});
	expect(hits).toEqual([]);
});

test('Pause works in a browser that has never heard of :has', async ({ page }) => {
	// Such a browser throws away the whole of any rule that uses it.
	await page.evaluate(() => {
		const strip = (rules: CSSRuleList, from: CSSStyleSheet | CSSGroupingRule) => {
			for (let i = rules.length - 1; i >= 0; i--) {
				const rule = rules[i];
				if (rule instanceof CSSStyleRule && rule.selectorText.includes(':has(')) from.deleteRule(i);
				else if (rule instanceof CSSGroupingRule) strip(rule.cssRules, rule);
			}
		};
		for (const sheet of document.styleSheets) strip(sheet.cssRules, sheet);
	});
	const ring = ringNamed(page);
	await ring.getByRole('button', { name: 'Pause' }).click();
	await page.mouse.move(0, 0);
	await expect.poll(() => moves(ring.locator('.orbital-ring__slot').first())).toBe(0);
});

test('the worries can be read on a small phone, and there is a path to follow', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload({ waitUntil: 'networkidle' });
	const ring = ringNamed(page);
	const sizes = await ring.locator('.orbital-ring__slot > *').evaluateAll((all) => all.map((w) => parseFloat(getComputedStyle(w).fontSize)));
	expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
	const { path, items } = await ring.evaluate((el) => {
		const circle = el.querySelector('.circle')!;
		const style = getComputedStyle(circle, '::before');
		const slot = el.querySelector('.orbital-ring__slot')!.getBoundingClientRect();
		const box = circle.getBoundingClientRect();
		// How far in from the edge the line is, and how far in the middle of an item is.
		return {
			path: style.borderTopStyle === 'none' ? -1 : parseFloat(style.top),
			items: slot.y + slot.height / 2 - box.y
		};
	});
	expect(Math.abs(path - items)).toBeLessThanOrEqual(2);
});

test('the circle is round on a small phone, not oval', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const box = (await ringNamed(page).locator('.circle').boundingBox())!;
	expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
});
