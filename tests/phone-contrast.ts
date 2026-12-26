import { expect, type Locator } from '@playwright/test';

// Composite solid CSS colours from the outside in. A translucent line highlight
// in CodeBlock still shows the editor background underneath it.
export async function expectReadable(labels: Locator) {
	await expect(labels.first()).toBeAttached();
	await expect.poll(() => labels.evaluateAll(elements => {
		const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
		function paint(css: string) {
			ctx.fillStyle = css;
			ctx.fillRect(0, 0, 1, 1);
		}
		function luminance() {
			const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
			if (alpha !== 255) throw new Error('No opaque surface behind label');
			function linear(channel: number) {
				const value = channel / 255;
				return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
			}
			return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
		}
		return elements.filter(label => {
			const layers: string[] = [];
			for (let surface: Element | null = label; surface; surface = surface.parentElement) {
				layers.push(getComputedStyle(surface).backgroundColor);
				if (surface.matches('.ltb-btn--active')) {
					const pill = surface.parentElement!.querySelector('.ltb-pill')!;
					layers.push(getComputedStyle(pill).backgroundColor);
				} else if (surface.matches('.segmented input:checked + .face')) {
					layers.push(getComputedStyle(surface.closest('.segmented')!, '::before').backgroundColor);
				}
			}
			ctx.globalAlpha = 1;
			ctx.clearRect(0, 0, 1, 1);
			for (const css of layers.reverse()) paint(css);
			const b = luminance();
			const caption = label.closest('.cr-caption');
			if (caption) ctx.globalAlpha = Number(getComputedStyle(caption).opacity);
			paint(getComputedStyle(label).color);
			const a = luminance();
			return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
		}).map(label => label.textContent);
	})).toEqual([]);
}
