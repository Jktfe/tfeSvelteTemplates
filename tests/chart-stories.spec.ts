import { expect, test } from '@playwright/test';

test('radialcluster keeps cat names readable when switching themes and shortlist layers', async ({ page }) => {
	await page.goto('/radialcluster', { waitUntil: 'networkidle' });
	const story = page.locator('.chart-story');
	for (const [branch, example] of [['Food', 'Crumpet'], ['Plants', 'Willow'], ['Space', 'Orbit'], ['Shortlist', 'Nova']]) {
		const choice = story.getByLabel('Name ideas').getByRole('button', { name: branch, exact: true });
		await choice.click();
		await expect(choice).toHaveAttribute('aria-pressed', 'true');
		if (branch === 'Shortlist') {
			const less = story.getByRole('button', { name: 'Show fewer layers' });
			const more = story.getByRole('button', { name: 'Show more layers' });
			const count = story.locator('.layer-count');
			await expect(count).toHaveText('2 rings');
			for (const button of [less, more]) {
				const box = (await button.boundingBox())!;
				expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
			}
			await expect(more).toBeDisabled();
			if (test.info().project.use.hasTouch) {
				await less.tap();
				await expect(less).toHaveCSS('outline-style', 'none');
			} else {
				await less.hover();
				await expect(less).toHaveCSS('outline-style', 'solid');
				await less.click();
			}
			await expect(count).toHaveText('1 ring');
			await expect(story.locator('.labels tspan')).toHaveText(['Cat', 'Food', 'Plants', 'Space']);
			await less.click();
			await expect(story.locator('.labels tspan')).toHaveText(['Cat']);
			await expect(count).toHaveText('0 rings');
			await expect(less).toBeDisabled();
			await more.click();
			await more.click();
		} else {
			await expect(story.locator('.layer-controls')).toHaveCount(0);
		}
		const names = story.locator('.labels tspan');
		await expect(names).toHaveCount(branch === 'Shortlist' ? 10 : 9);
		await expect(names.filter({ hasText: example })).toBeVisible();
		expect(await names.evaluateAll(labels => {
			const chart = labels[0].closest('svg')!.getBoundingClientRect();
			const boxes = labels.map(label => label.getBoundingClientRect());
			return boxes.every((box, i) => box.height >= 12 && box.left >= chart.left &&
				box.right <= chart.right && boxes.every((other, j) => i === j ||
					box.right <= other.left || other.right <= box.left ||
					box.bottom <= other.top || other.bottom <= box.top));
		})).toBe(true);
	}
});

for (const route of ['sunburst', 'linechart', 'barchart', 'donutchart', 'sparkline']) {
	test(`${route} labels its made-up data and lets visitors explore it`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const story = page.locator('.chart-story');
		await expect(story.getByText(/made-up/)).toBeVisible();
		if (['linechart', 'barchart', 'donutchart'].includes(route)) {
			await expect(story.locator('.lc, .bar-chart, .donut').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		}
		expect(await story.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);

		if (route === 'sunburst') {
			await expect(story.locator('.labels')).not.toContainText('The biscuit hunt');
			await story.locator('[aria-label="Hall: 12"]').press('Enter');
			await expect(story.locator('.breadcrumb')).toContainText('Hall');
			await expect(story.locator('.labels')).not.toContainText('Sofa');
			const back = story.getByRole('button', { name: 'Zoom out to parent' });
			await expect(back).toBeFocused();
			await back.press('Enter');
			await expect(back).toHaveCount(0);
			await expect(story.locator('[aria-label="Hall: 12"]')).toBeFocused();
			await expect(story.locator('.labels')).toContainText('Sofa');
			await story.locator('summary').click();
			await expect(story.getByText(/Boot \(8\)/)).toBeVisible();
		} else if (route === 'barchart') {
			const chart = story.locator('.bar-chart').first();
			await chart.locator('.column').last().focus();
			await expect(chart.locator('.tip:visible')).toHaveText(/Fri\s*Pickle 9\s*Toast 7/);
			await story.getByRole('button', { name: 'Together' }).click();
			await expect(chart.locator('.number:visible')).toHaveCount(10);
		} else if (route === 'linechart') {
			await story.locator('.lc-plot').press('ArrowRight');
			await expect(story.locator('.lc-tooltip-list')).toContainText('Biscuits left');
		} else if (route === 'donutchart') {
			await story.getByRole('button', { name: 'Pie' }).click();
			await expect(story.locator('.donut.pie')).toBeVisible();
			await story.getByRole('button', { name: 'Ring' }).click();
			await expect(story.locator('.donut .centre >> nth=0')).toContainText('20');
		} else {
			await expect(story.locator('.sparkline__area')).toHaveCount(3);
			await story.getByRole('button', { name: 'Shade under the lines' }).click();
			await expect(story.locator('.sparkline__area')).toHaveCount(0);
		}
	});
}

test('bubblepacking keeps every bubble in bounds and gives its full value on selection', async ({ page }, testInfo) => {
	await page.goto('/bubblepacking', { waitUntil: 'networkidle' });
	const plot = page.locator('.bubble-svg').first();
	const circles = plot.locator('circle');
	await expect(page.locator('.chart-story')).toContainText('made-up haul');
	await expect(circles).toHaveCount(7);
	await expect(plot).not.toContainText('…');
	expect(await plot.evaluate(svg => {
		const frame = svg.getBoundingClientRect();
		const boxes = Array.from(svg.querySelectorAll('circle'), c => c.getBoundingClientRect());
		return boxes.every((b, i) => b.left >= frame.left && b.right <= frame.right &&
			b.top >= frame.top && b.bottom <= frame.bottom && boxes.slice(i + 1).every(other =>
				Math.hypot(b.left + b.width / 2 - other.left - other.width / 2,
					b.top + b.height / 2 - other.top - other.height / 2) >= (b.width + other.width) / 2));
	})).toBe(true);
	const note = page.locator('.bubble-packing-container').getByRole('tooltip');
	for (const name of ['Receipts: 41', 'Hair ties: 17', 'Coins: 9', 'Pens: 6', 'Clips: 5', 'Keys: 3', 'Mint: 1']) {
		const pick = plot.getByRole('button', { name, exact: true });
		if (testInfo.project.use.hasTouch) await pick.tap();
		else await pick.press('Enter');
		await expect(note).toHaveText(name);
		await expect(page.locator('.chart-story .find')).toContainText(name.split(':')[0]);
		await expect.poll(() => pick.evaluate(el => {
			const frame = el.closest('svg')!.getBoundingClientRect();
			const tip = el.closest('.bubble-packing-container')!.querySelector('.tfe-bubble-tip')!.getBoundingClientRect();
			const bubble = el.getBoundingClientRect();
			const x = bubble.left + bubble.width / 2;
			const y = bubble.top + bubble.height / 2;
			return tip.left >= frame.left - 1 && tip.right <= frame.right + 1 &&
				tip.top >= Math.max(0, frame.top) - 1 && tip.bottom <= Math.min(innerHeight, frame.bottom) + 1 &&
				tip.left <= x + 1 && tip.right >= x - 1 && Math.min(Math.abs(tip.top - y), Math.abs(tip.bottom - y)) <= 20;
		})).toBe(true);
	}
	await expect(page.locator('.chart-story .find')).toContainText('Age unknown');
	await page.setViewportSize({ width: 390, height: 300 });
	const mint = plot.getByRole('button', { name: 'Mint: 1' });
	await mint.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 8));
	await expect(note).toBeInViewport({ ratio: 1 });
	await mint.press('Escape');
	await expect(note).toHaveCount(0);
});
