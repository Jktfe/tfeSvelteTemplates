import { expect, test } from '@playwright/test';

// Check painted colours, including SVG text and the line that uses Sparkline's default stroke.
const examples = [
	['datagrid', '.data-grid .scroller', 'backgroundColor'],
	['datagrid', '.data-filters', 'backgroundColor'],
	['barchart', '.bar-chart .ticks', 'color'],
	['linechart', '.lc-tick', 'fill'],
	['donutchart', '.donut', 'color'],
	['sparkline', '.spark-section:nth-of-type(2) .sparkline__line', 'stroke'],
	['calendarheatmap', '.legend-cell', 'backgroundColor'],
	['statcard', '.stat-card', 'backgroundColor']
] as const;

for (const [route, selector, property] of examples) {
	test(`${route} ${selector} follows the page, section and system theme`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		const demo = page.locator('.cp-demo__shell');
		const target = demo.locator(selector).first();
		const colour = () => target.evaluate((el, key) => getComputedStyle(el)[key], property);
		const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
		const light = await colour();
		await toggle.click();
		await expect.poll(colour).not.toBe(light);
		const dark = await colour();

		if (selector === '.data-filters') {
			await target.locator('details').evaluate((el: HTMLDetailsElement) => (el.open = true));
			await expect(target.locator('input[type="date"]').first()).toHaveCSS('color-scheme', 'dark');
		}
		if (route === 'datagrid') {
			// Keep search, paging and date fields in view even when the table is very wide.
			const fits = await target.evaluate((el) => {
				const stage = el.closest('.dg-stage')!.getBoundingClientRect();
				const controls = el.querySelectorAll('input, button');
				return Array.from(controls).every((control) => {
					const box = control.getBoundingClientRect();
					return box.left >= stage.left && box.right <= stage.right;
				});
			});
			expect(fits).toBe(true);
		}
		await demo.evaluate((el) => el.setAttribute('data-theme', 'light'));
		await expect.poll(colour).toBe(light);
		await toggle.click();
		await demo.evaluate((el) => el.setAttribute('data-theme', 'dark'));
		await expect.poll(colour).toBe(dark);

		await demo.evaluate((el) => el.removeAttribute('data-theme'));
		await expect.poll(colour).toBe(light);
		await page.locator('html').evaluate((el) => el.removeAttribute('data-theme'));
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(colour).toBe(dark);
	});
}

test('CalendarHeatmap presets share the empty colour and the selected day stays in view', async ({ page }) => {
	await page.goto('/calendarheatmap', { waitUntil: 'networkidle' });
	const calendars = page.locator('.cp-demo__shell .calendar-heatmap-container');
	const palette = (index: number) =>
		calendars.nth(index).locator('.legend-cell').evaluateAll((cells) =>
			cells.map((cell) => getComputedStyle(cell).backgroundColor)
		);
	const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
	const presets = ['Catnip', 'Sofa velvet', 'Fish bowl', 'Ginger tom'];
	const light: string[] = [];
	const empty = (await palette(0))[0];
	for (const name of presets) {
		await page.getByRole('button', { name }).click();
		const colours = await palette(0);
		expect(colours[0]).toBe(empty);
		light.push(colours[colours.length - 1]);
	}
	await toggle.click();
	const dark: string[] = [];
	const darkEmpty = (await palette(0))[0];
	expect(darkEmpty).not.toBe(empty);
	for (const name of presets) {
		await page.getByRole('button', { name }).click();
		const colours = await palette(0);
		expect(colours[0]).toBe(darkEmpty);
		expect(new Set(colours).size).toBe(5);
		expect(colours[colours.length - 1]).not.toBe(light[dark.length]);
		dark.push(colours[colours.length - 1]);
	}
	expect(new Set(dark).size).toBe(presets.length);

	const calendar = calendars.first();
	await calendar.locator('.calendar-cell:visible').last().click();
	const tip = calendar.locator('.detail');
	await expect(tip).toBeVisible();
	const bounds = await calendar.boundingBox();
	const box = await tip.boundingBox();
	expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
	expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
});
