import { expect, test, type Page } from '@playwright/test';

// Svelte stops our styles getting out, but it doesn't stop the page's getting in.
// Plenty of sites have a .card of their own, so ours need names that nobody else has.
for (const name of ['countdown', 'expandingcard', 'shufflegrid', 'flipcard', 'kanban', 'scratchtoreveal', 'tilt3d', 'timeline']) {
	test(`${name} looks the same on a site with its own .card`, async ({ page }) => {
		await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') }); // So nothing ticks between the two looks.
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(`/${name}`, { waitUntil: 'networkidle' });
		await page.clock.pauseAt(new Date('2026-06-01T10:01:00Z'));
		await page.evaluate(() => document.fonts.ready);
		const look = () =>
			page.locator('main').evaluate((main) =>
				[...main.querySelectorAll('*')].map((el) => {
					const { x, width, height } = el.getBoundingClientRect();
					const { color, backgroundColor, borderTopWidth, borderTopLeftRadius } = getComputedStyle(el);
					return [el.tagName, ...[x, width, height].map(Math.round), color, backgroundColor, borderTopWidth, borderTopLeftRadius].join(' ');
				})
			);
		const before = await look();
		expect(before.length).toBeGreaterThan(50);
		await page.addStyleTag({ content: '.card { display: block; width: 18rem; margin: 20px; padding: 24px; border: 5px solid; border-radius: 2px; background-color: hotpink; color: navy }' });
		const after = await look();
		expect(after.filter((one, i) => one !== before[i])).toEqual([]);
	});
}

// The same goes for other everyday names. These are the shapes Bootstrap gives them.
const TOOLTIP = '.tooltip { opacity: 0; font-size: 11px }';
const ROW = '.row { display: flex; flex-wrap: wrap; margin: 0 -15px }';
const CLOSE = '.close { float: right; opacity: 0.5; font-size: 30px }';

const others: [route: string, theirs: string, ours: string, openIt?: (page: Page) => Promise<void>][] = [
	['tooltip', TOOLTIP, 'tfe-tooltip'],
	['sunburst', TOOLTIP, 'tfe-sunburst-tip', (page) => page.locator('.sunburst-container path[role=button]').first().focus()],
	['radialcluster', TOOLTIP, 'tfe-radial-tip', (page) => page.locator('.radial-cluster-container .node').first().focus()],
	['bubblepacking', TOOLTIP, 'tfe-bubble-tip', (page) => page.locator('.bubble-packing-container svg [role=button]').first().focus()],
	['sidebar', ROW, 'tfe-sidebar-row', (page) => page.getByRole('button', { name: 'Open the phone menu' }).click()],
	['barchart', ROW, 'tfe-chart-row'],
	['ratingstars', ROW, 'tfe-stars-row'],
	['ripplegrid', ROW, 'tfe-ripple-row'],
	['toastnotification', CLOSE, 'tfe-toast-close', (page) => page.locator('main').getByRole('button', { name: 'Kettle' }).first().click()],
	['morphingdialog', CLOSE, 'tfe-dialog-close', (page) => page.locator('main button[commandfor]').first().click()]
];

for (const [route, theirs, ours, openIt] of others) {
	test(`${route} looks the same on a site with its own ${theirs.split(' ')[0]}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(`/${route}`, { waitUntil: 'networkidle' });
		await page.evaluate(() => document.fonts.ready);
		await openIt?.(page);

		// Looks for the page's name as well as ours, so it can fail on the old name too.
		await expect(page.locator(`.${ours}, ${theirs.split(' ')[0]}`).filter({ visible: true }).first()).toBeVisible();
		await page.waitForTimeout(400); // Lets anything that's opening settle.

		const [before, after] = await page.evaluate((theirs) => {
			const look = () =>
				[...document.body.querySelectorAll('*')].map((el) => {
					if (!el.checkVisibility()) return 'hidden'; // Such as a closed <details>, whose sizes can't be trusted.
					const { x, y, width, height } = el.getBoundingClientRect();
					const { opacity, display, fontSize } = getComputedStyle(el);
					return [el.tagName, ...[x, y, width, height].map(Math.round), opacity, display, fontSize].join(' ');
				});
			const still = document.head.appendChild(document.createElement('style'));
			still.textContent = '* { transition: none !important; animation-play-state: paused !important }';
			const before = look();
			document.head.appendChild(document.createElement('style')).textContent = theirs;
			return [before, look()];
		}, theirs);
		expect(after.flatMap((one, i) => (one === before[i] ? [] : [`${before[i]} became ${one}`]))).toEqual([]);
	});
}
