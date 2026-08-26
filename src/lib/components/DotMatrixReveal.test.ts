/**
 * ============================================================
 * DotMatrixReveal Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders the base image with alt text
 *   ✓ Canvas overlay is aria-hidden
 *   ✓ Wrapper exposes role="img" with the alt as its label
 *   ✓ Reduced-motion crossfade image is present but hidden
 *   ✓ Forwards extra classes
 *
 * The cell-grid maths are exercised through the browser demo
 * (canvas pixel assertions are environment-dependent); the pure
 * geometry guard (resolvedCellSize) is covered indirectly via the
 * cell-cap contract documented in the component header.
 *
 * Run:
 *   bun run test -- DotMatrixReveal
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import DotMatrixReveal from './DotMatrixReveal.svelte';

const base = { src: '/img/a.jpg', hoverSrc: '/img/b.jpg', alt: 'Product photo' };

describe('DotMatrixReveal', () => {
	it('renders the base image with alt text', () => {
		const { container } = render(DotMatrixReveal, { props: base });
		const img = container.querySelector('img.base') as HTMLImageElement;
		expect(img).toBeTruthy();
		expect(img.getAttribute('alt')).toBe('Product photo');
		expect(img.getAttribute('src')).toBe('/img/a.jpg');
	});

	it('keeps the canvas overlay aria-hidden', () => {
		const { container } = render(DotMatrixReveal, { props: base });
		const canvas = container.querySelector('canvas.veil');
		expect(canvas?.getAttribute('aria-hidden')).toBe('true');
	});

	it('exposes role="img" with the alt as the accessible label', () => {
		const { container } = render(DotMatrixReveal, { props: base });
		const wrap = container.querySelector('.dot-matrix') as HTMLElement;
		expect(wrap.getAttribute('role')).toBe('img');
		expect(wrap.getAttribute('aria-label')).toBe('Product photo');
	});

	it('is decorative-only — no tab stop, full information parity via alt', () => {
		const { container } = render(DotMatrixReveal, { props: base });
		const wrap = container.querySelector('.dot-matrix') as HTMLElement;
		// No tabindex: the reveal carries no unique information, so keyboard
		// users lose nothing and we don't add a dead tab stop (a11y linter-clean).
		expect(wrap.getAttribute('tabindex')).toBeNull();
	});

	it('includes the reduced-motion crossfade image, hidden from AT', () => {
		const { container } = render(DotMatrixReveal, { props: base });
		const cross = container.querySelector('img.crossfade');
		expect(cross).toBeTruthy();
		expect(cross?.getAttribute('aria-hidden')).toBe('true');
		expect(cross?.getAttribute('src')).toBe('/img/b.jpg');
	});

	it('forwards extra classes', () => {
		const { container } = render(DotMatrixReveal, { props: { ...base, class: 'hero-reveal' } });
		const wrap = container.querySelector('.dot-matrix') as HTMLElement;
		expect(wrap.classList.contains('hero-reveal')).toBe(true);
	});
});
