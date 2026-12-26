import { test, expect } from '@playwright/test';
import { componentCatalogEntries } from '../src/lib/componentCatalog';

// One test per page. Run one size with --grep 'walk 320px', or split with --shard.
// Synthetic clicks check responsiveness. Typing, dragging, sliders, sign-in and hit targets need separate tests.
const paths = [...new Set(componentCatalogEntries.map(({ item }) => item.href))];
test.describe.configure({ mode: 'parallel' });
test.use({ serviceWorkers: 'block', acceptDownloads: false });

for (const width of [1440, 320]) {
	test.describe(`walk ${width}px`, () => {
		test.skip(({ browserName }) => browserName !== 'chromium');
		test.use({ viewport: { width, height: 900 } });

		for (const path of paths) {
			test(path, async ({ page, context, baseURL }) => {
				const origin = new URL(baseURL!).origin;
				await context.routeWebSocket('**/*', socket => {
					if (new URL(socket.url()).host === new URL(origin).host) socket.connectToServer();
					else void socket.close();
				});
				await context.route('**/*', route => {
					const req = route.request();
					if (new URL(req.url()).origin !== origin || req.method() !== 'GET') return route.abort();
					return route.continue();
				});
				page.on('download', file => void file.cancel());
				page.on('popup', popup => void popup.close());
				await context.addInitScript(() => {
					window.open = () => null;
					Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
					document.addEventListener('submit', e => e.preventDefault(), true);
					document.addEventListener('click', e => {
						if (e.target instanceof Element && e.target.closest('a')) e.preventDefault();
					}, true);
				});
				const errors: string[] = [];
				page.on('pageerror', error => errors.push(error.message));
				const response = await page.goto(path, { waitUntil: 'networkidle' });
				expect(response?.ok(), path).toBeTruthy();
				// Include same-site sandboxes such as the little website inside the Navbar demo.
				for (const frame of page.frames()) {
					if (!frame.url().startsWith(origin + '/')) continue;
					const scope = frame === page.mainFrame() ? '.cp-demo, main .component-section' : 'body';
					const seen = new Set<string>();
					const skipped = new Set<string>();
					let previous = 'page load';
					for (;;) {
						const next = await frame.evaluate(({ pressed, scope }) => {
							const roots = document.querySelectorAll(document.querySelector('dialog:modal') ? 'dialog:modal' : scope);
							const buttons = Array.from(roots).flatMap(root =>
								Array.from(root.querySelectorAll<HTMLElement>('button,summary,[role="button"],[role="tab"],input[type="checkbox"],input[type="radio"],[role="treeitem"]'))
							);
							const counts = new Map<string, number>();
							for (const button of buttons) {
								if (button.closest('[inert]') || !button.getClientRects().length || getComputedStyle(button).visibility === 'hidden') continue;
								const caption = button instanceof HTMLInputElement ? button.labels?.[0]?.textContent?.trim() : '';
								const label = button.ariaLabel || caption || button.title || button.textContent?.trim() || button.tagName;
								const name = label.replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 80);
								const n = (counts.get(name) ?? 0) + 1;
								counts.set(name, n);
								const key = name + ' ' + n;
								if (pressed.includes(key) || button.dataset.walk === 'done') continue;
								button.dataset.walk = 'next';
								return { key, disabled: button.matches(':disabled,[aria-disabled="true"]') };
							}
						}, { pressed: [...seen], scope });
						if (!next) {
							// A second painting can open the same dialog with an already visited Close button.
							if (!await frame.locator('dialog:modal').count()) break;
							await page.keyboard.press('Escape');
							await frame.locator('dialog:modal').first().waitFor({ state: 'detached', timeout: 1000 }).catch(() => {});
							if (await frame.locator('dialog:modal').count()) {
								skipped.add('modal stayed open after Escape');
								break;
							}
							continue;
						}
						seen.add(next.key);
						const target = frame.locator('[data-walk="next"]');
						if (next.disabled) {
							await target.evaluate(el => el.removeAttribute('data-walk'));
							skipped.add(next.key + ' (disabled)');
							continue;
						}
						await test.step(`${path} / ${next.key} after ${previous}`, async () => {
							await target.evaluate(el => {
								(el as HTMLElement).dataset.walk = 'done';
								// SVG controls have no click() method.
								el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
							});
							await frame.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done, 0))));
							expect(errors).toEqual([]);
						}, { timeout: 2000 });
						previous = next.key;
					}
					// A delayed action can freeze the page after its last click has returned.
					if (previous !== 'page load') {
						await test.step(`${path} / final response after ${previous}`, async () => {
							await frame.evaluate(() => new Promise<void>(done => setTimeout(() => requestAnimationFrame(() => done()), 500)));
						}, { timeout: 2000 });
					}
					expect(errors).toEqual([]);
					if (!seen.size && page.frames().length === 1) skipped.add('no visible controls');
					if (skipped.size) console.log(path, 'skipped', skipped.size, [...skipped].slice(0, 3).join(', '));
				}
			});
		}
	});
}
