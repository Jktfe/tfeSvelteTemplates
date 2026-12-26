import { expect, test } from '@playwright/test';

/*
 * `container-type: inline-size` makes something forget how wide its contents are, so in a
 * flex row it shrinks to nothing unless it has a width of its own. This puts each component
 * that uses it on its outside in a flex row, next to something else.
 */
const components = [
	['/animatedbeam', '.animated-beam'],
	['/cardstack', '.stack-container'],
	['/comicreader', '.tfe-comic'],
	['/domegallery', '.tfe-dome'],
	['/infinitecardslider', '.card-slider'],
	['/photocube', '.photo-cube'],
	['/photoring', '.photo-ring'],
	['/timeline', '.timeline']
];

for (const [route, root] of components) {
	test(`${root} fills the space it is given in a flex row`, async ({ page }) => {
		await page.goto(route, { waitUntil: 'networkidle' });
		const widths = await page.locator(root).first().evaluate((el) => {
			const row = document.createElement('div');
			row.style.cssText = 'display: flex; width: 300px';
			document.body.append(row);
			row.append(el);
			const alone = el.getBoundingClientRect().width;
			const neighbour = document.createElement('div');
			neighbour.style.cssText = 'flex: none; width: 60px';
			row.append(neighbour);
			return [alone, el.getBoundingClientRect().width].map(Math.round);
		});
		expect(widths).toEqual([300, 240]);
	});
}

// BeforeAfter gets its shape from a picture, so a small one mustn't make it small.
test('.before-after fills a flex row, even with a small picture', async ({ page }) => {
	await page.goto('/beforeafter', { waitUntil: 'networkidle' });
	const widths = await page.locator('.before-after').first().evaluate(async (el) => {
		const small = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60"/>';
		for (const img of el.querySelectorAll('img')) {
			img.src = small;
			await img.decode();
		}
		const row = document.createElement('div');
		row.style.cssText = 'display: flex; width: 300px';
		document.body.append(row);
		row.append(el);
		const alone = el.getBoundingClientRect().width;
		const neighbour = document.createElement('div');
		neighbour.style.cssText = 'flex: none; width: 60px';
		row.append(neighbour);
		return [alone, el.getBoundingClientRect().width].map(Math.round);
	});
	expect(widths).toEqual([300, 240]);
});
