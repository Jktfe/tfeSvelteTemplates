import { expect, test, type Page } from '@playwright/test';

const pages = [
	'noisefield', 'perspectivegrid', 'aurora-backdrop', 'meshgradient',
	'animatedbeam', 'shineborder', 'electricborder', 'shinytext'
];

/** How many things in the demo are moving for ever, whether CSS, an SVG or a script moves them. */
const moving = (page: Page) =>
	page.locator('.cp-demo__shell').evaluate(async (demo) => {
		// Something off the screen may be skipped altogether, and rightly, so go and look at it.
		demo.scrollIntoView({ behavior: 'instant' });
		await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
		const css = document.getAnimations().filter((animation) => {
			const { target, getComputedTiming } = animation.effect as KeyframeEffect;
			return demo.contains(target) && animation.playState === 'running' && getComputedTiming.call(animation.effect).iterations === Infinity;
		});
		const svgs = [...demo.querySelectorAll('svg')].filter((svg) => svg.querySelector('animate') && !svg.animationsPaused());
		return css.length + svgs.length;
	});

for (const route of pages) {
	test(`one button stops everything on /${route}, and starts it again`, async ({ page }) => {
		await page.goto('/' + route, { waitUntil: 'networkidle' });
		await expect.poll(() => moving(page)).toBeGreaterThan(0);
		await page.locator('.cp-demo__shell').getByRole('button', { name: 'Pause', exact: true }).click();
		await expect.poll(() => moving(page)).toBe(0);
		await page.locator('.cp-demo__shell').getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(() => moving(page)).toBeGreaterThan(0);
	});
}

test('each noise in the house can be shushed and woken', async ({ page }) => {
	await page.goto('/equalizerbars', { waitUntil: 'networkidle' });
	const dancing = page.locator('.cp-demo__shell li .dancing');
	const all = await dancing.count();
	expect(all).toBeGreaterThan(0);
	await page.getByRole('button', { name: /^Shush/ }).first().click();
	await expect(dancing).toHaveCount(all - 1);
	await page.getByRole('button', { name: /^Wake/ }).first().click();
	await expect(dancing).toHaveCount(all);
});
