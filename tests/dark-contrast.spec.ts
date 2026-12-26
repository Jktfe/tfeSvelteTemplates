import { test } from '@playwright/test';
import { blankMapTiles } from './blank-map-tiles';
import { componentCatalogEntries } from '../src/lib/componentCatalog';

// AUDIT_BASE_URL=http://localhost:5180 bun run test:e2e dark-contrast --project=chromium --reporter=list
// Findings are review candidates. They never fail the test.
const base = process.env.AUDIT_BASE_URL;
test.skip(!base, 'Set AUDIT_BASE_URL to run this catalogue-wide report.');
const routes = [...new Set(componentCatalogEntries.map(({ item }) => item.href))];

test.use({ viewport: { width: 375, height: 812 }, colorScheme: 'dark' });

test('report dark catalogue text contrast', async ({ page }) => {
	test.setTimeout(Math.max(60000, routes.length * 20000));
	await page.addInitScript(() => {
		HTMLMediaElement.prototype.play = async () => {};
		document.addEventListener('play', (e) => {
			if (e.target instanceof HTMLMediaElement) e.target.pause();
		}, true);
		localStorage.setItem('tfe-theme', 'dark');
	});
	await page.route('**/*', (route) => {
		const request = route.request();
		return request.resourceType() === 'media' || /\.(mp3|wav|ogg|m4a|mp4|webm|mov)(\?|$)/i.test(request.url())
			? route.abort() : route.continue();
	});
	await blankMapTiles(page); // Playwright asks the newest route first.

	let scanned = 0;
	let failures = 0;
	for (const path of routes) {
		const url = new URL(path, base);
		try {
			const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 12000 });
			if (!response?.ok()) throw new Error('HTTP ' + response?.status());
			await page.locator('html[data-theme="dark"] main').first().waitFor({ timeout: 4000 });
			// Let short entrance fades (including SVG labels) settle before sampling.
			await page.waitForTimeout(1200);
			await page.evaluate(async () => {
				await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1200))]);
				await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			});
			if (new URL(page.url()).pathname.replace(/\/$/, '') !== url.pathname.replace(/\/$/, '')) {
				throw new Error('redirected to ' + page.url());
			}
			const { checked, findings } = await page.evaluate(scanText);
			if (!checked) throw new Error('No measurable text');
			scanned++;
			failures += findings.length;
			for (const finding of findings) console.log('[contrast]', JSON.stringify({ url: url.href, ...finding }));
			console.log('[scanned]', url.href, { checked, failures: findings.length });
		} catch (error) {
			console.warn('[unscanned]', url.href, String(error).split('\n')[0]);
		}
	}
	console.log('[summary]', { routes: routes.length, scanned, unscanned: routes.length - scanned, failures });
});

// Runs entirely inside the page. Measure rendered text fragments across the
// document, including those below the viewport. No clicks or media interaction.
function scanText() {
	type Color = [number, number, number, number];
	const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
	const colors = new Map<string, Color>();
	function color(css: string): Color | undefined {
		if (colors.has(css)) return colors.get(css);
		if (!CSS.supports('color', css)) return;
		ctx.clearRect(0, 0, 1, 1);
		ctx.fillStyle = css;
		ctx.fillRect(0, 0, 1, 1);
		const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
		const value: Color = [r, g, b, a / 255];
		colors.set(css, value);
		return value;
	}
	function over(front: Color, back: Color): Color {
		const f = front[3], b = back[3] * (1 - f), a = f + b;
		if (!a) return [0, 0, 0, 0];
		const channel = (i: number) => (front[i] * f + back[i] * b) / a;
		return [channel(0), channel(1), channel(2), a];
	}
	function luminance(c: Color) {
		const linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		return 0.2126 * linear(c[0] / 255) + 0.7152 * linear(c[1] / 255) + 0.0722 * linear(c[2] / 255);
	}

	const styles = new Map<Element, CSSStyleDeclaration>();
	function style(el: Element) {
		if (!styles.has(el)) styles.set(el, getComputedStyle(el));
		return styles.get(el)!;
	}
	const media = Array.from(document.querySelectorAll('img,video,canvas,iframe,svg image'))
		.filter(el => style(el).visibility === 'visible' && Number(style(el).opacity))
		.map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
	const range = document.createRange();
	const findings = new Map<string, { label: string; ratio: number; required: number; y: number }>();
	let checked = 0;
	function inspect(el: Element, text: string, rects: DOMRectList) {
		const label = text.trim().replace(/\s+/g, ' ').slice(0, 120);
		// Inactive controls are exempt from the text contrast requirement.
		if (!label || el.closest('script,style,noscript,template,textarea,select,option,:disabled,[aria-disabled="true"]')) return;
		// Separators in the page header and demo are decorative. Keep measuring links.
		if (el.matches('.cp-crumb [aria-hidden="true"], .crumb-sep[aria-hidden="true"]') &&
			/^[/›→]$/.test(label)) return;
		// Colour emoji use their own palette. Never skip adjacent words or digits.
		if (/^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D| )*$/u.test(label)) return;
		const s = style(el);
		if (s.visibility !== 'visible' || parseFloat(s.fontSize) === 0) return;
		const fill = s.getPropertyValue('-webkit-text-fill-color');
		const ink = color(el instanceof SVGElement ? s.fill : (fill && fill !== 'currentcolor' ? fill : s.color));
		if (!ink?.[3]) return;
		let fg: Color = [...ink], bg: Color = [0, 0, 0, 0];
		if (el instanceof SVGElement) fg[3] *= Number(s.fillOpacity);
		if (!fg[3]) return;
		let left = 0, right = document.documentElement.clientWidth, top = -scrollY;
		let bottom = document.documentElement.scrollHeight - scrollY;
		for (let p: Element | null = el; p; p = p.parentElement) {
			const st = style(p);
			const opacity = Number(st.opacity);
			if (!opacity || st.display === 'none' || st.contentVisibility === 'hidden' ||
				st.clipPath !== 'none' || st.clip !== 'auto' || st.filter !== 'none' ||
				st.mixBlendMode !== 'normal' || (st.maskImage && st.maskImage !== 'none')) return;
			if (st.position === 'fixed') {
				top = Math.max(top, 0);
				bottom = Math.min(bottom, innerHeight);
			}
			if (p !== document.body && p !== document.documentElement && st.display !== 'contents' &&
				(st.overflowX !== 'visible' || st.overflowY !== 'visible')) {
				const r = p.getBoundingClientRect();
				if (st.overflowX !== 'visible') { left = Math.max(left, r.left); right = Math.min(right, r.right); }
				if (st.overflowY !== 'visible') { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
			}
			// Composite the painted and blank versions of the same group.
			// Apply element opacity once, after painting its children and surface.
			if (bg[3] < 1 && st.display !== 'contents') {
				if (st.backgroundImage !== 'none' || st.backgroundClip === 'text' ||
					(st.backdropFilter && st.backdropFilter !== 'none')) return;
				// These controls paint selection behind the text on a separate layer.
				let paint = st.backgroundColor;
				if (p.matches('.ltb-btn--active')) {
					const pill = p.parentElement?.querySelector('.ltb-pill');
					if (pill) {
						const box = pill.getBoundingClientRect();
						const tab = p.getBoundingClientRect();
						if (box.left <= tab.left + 1 && box.right >= tab.right - 1) paint = style(pill).backgroundColor;
					}
				} else if (p.matches('.segmented input:checked + .face')) {
					paint = getComputedStyle(p.closest('.segmented')!, '::before').backgroundColor;
				}
				// ScratchToReveal paints a solid SVG coat with a white shine above it.
				// Measure the unlit colour under the dark label before scratching starts.
				if (p.matches('.cover > svg.coating + p:not(.faded)')) {
					const coat = p.previousElementSibling?.querySelector('g[mask] > rect:first-child');
					if (coat) paint = style(coat).fill;
				}
				const surface = color(paint);
				if (!surface) return;
				fg = over(fg, surface);
				bg = over(bg, surface);
			}
			fg[3] *= opacity;
			bg[3] *= opacity;
		}
		if (bg[3] < 0.9999) return; // Unknown backing colour.
		const rect = Array.from(rects).find(r => Math.min(right, r.right) - Math.max(left, r.left) > 1 &&
			Math.min(bottom, r.bottom) - Math.max(top, r.top) > 1);
		if (!rect || media.some(m => m.left < rect.right && m.right > rect.left &&
			m.top < rect.bottom && m.bottom > rect.top)) return;
		checked++;
		const a = luminance(fg), b = luminance(bg);
		const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
		const size = parseFloat(s.fontSize);
		const required = size >= 24 || (size >= 56 / 3 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
		if (ratio >= required) return;
		const result = { label, ratio: Number(ratio.toFixed(3)), required, y: Math.round(rect.top + scrollY) };
		findings.set(JSON.stringify(result), result);
	}
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!node.parentElement || !node.textContent?.trim()) continue;
		range.selectNodeContents(node);
		inspect(node.parentElement, node.textContent, range.getClientRects());
	}
	for (const input of document.querySelectorAll<HTMLInputElement>('input[type="text"],input:not([type]),input[type="number"],input[type="search"]')) {
		if (input.value) inspect(input, input.value, input.getClientRects());
	}
	return { checked, findings: [...findings.values()] };
}
