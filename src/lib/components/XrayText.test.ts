/**
 * ============================================================
 * XrayText Tests
 * ============================================================
 *
 * Verifies the public contract:
 *  - renders the text inside a span (non-click mode)
 *  - renders the text inside a button (click mode)
 *  - data-pattern + data-density reflect props
 *  - mask URI is built for the requested pattern
 *  - reveal layer is hidden by default (revealOn='hover' / 'click')
 *  - reveal layer is visible when revealOn='always'
 *  - reveal layer is visible when manualOpen=true
 *  - click mode toggles on Enter / Space
 *  - aria-label is the visible text by default
 *  - aria-label includes revealText when set
 *  - dark-mode chrome-token flip block present in source
 *  - reduced-motion CSS is present in source
 *  - visually-hidden SR text is present
 * ============================================================
 */

import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import XrayText from './XrayText.svelte';
import XrayTextTestHarness from './XrayTextTestHarness.test.svelte';

describe('XrayText', () => {
	it('renders text inside a span by default (non-click mode)', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'HELLO', revealOn: 'hover' }
		});
		const span = container.querySelector('.xray');
		expect(span).toBeTruthy();
		expect(span?.tagName.toLowerCase()).toBe('span');
		expect(span?.textContent).toContain('HELLO');
	});

	it('renders text inside a button when revealOn="click"', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'CLICK', revealOn: 'click' }
		});
		const button = container.querySelector('button.xray');
		expect(button).toBeTruthy();
		expect(button?.textContent).toContain('CLICK');
	});

	it('exposes data-pattern + data-density attributes', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', pattern: 'cross', density: 'dense', revealOn: 'always' }
		});
		const root = container.querySelector('.xray') as HTMLElement;
		expect(root.getAttribute('data-pattern')).toBe('cross');
		expect(root.getAttribute('data-density')).toBe('dense');
	});

	it('renders the masked base layer with the pattern URI inline', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'TEST', pattern: 'dots', density: 'normal', revealOn: 'always' }
		});
		const base = container.querySelector('.xray__base') as HTMLElement;
		const style = base.getAttribute('style') ?? '';
		expect(style).toContain('--xray-mask:');
		expect(style).toContain('data:image/svg+xml');
	});

	it('reveal layer is hidden by default on hover mode', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealText: 'Y', revealOn: 'hover' }
		});
		const reveal = container.querySelector('.xray__reveal') as HTMLElement;
		expect(reveal.getAttribute('data-open')).toBe('false');
	});

	it('reveal layer is always visible when revealOn="always"', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealText: 'Y', revealOn: 'always' }
		});
		const reveal = container.querySelector('.xray__reveal') as HTMLElement;
		expect(reveal.getAttribute('data-open')).toBe('true');
	});

	it('reveal layer is visible when manualOpen=true and revealOn="manual"', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealText: 'Y', revealOn: 'manual', manualOpen: true }
		});
		const reveal = container.querySelector('.xray__reveal') as HTMLElement;
		expect(reveal.getAttribute('data-open')).toBe('true');
	});

	it('click mode toggles on Enter', async () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealText: 'Y', revealOn: 'click' }
		});
		const button = container.querySelector('button.xray') as HTMLElement;
		const reveal = () => container.querySelector('.xray__reveal') as HTMLElement;
		expect(reveal().getAttribute('data-open')).toBe('false');
		await fireEvent.keyDown(button, { key: 'Enter' });
		expect(reveal().getAttribute('data-open')).toBe('true');
		await fireEvent.keyDown(button, { key: 'Enter' });
		expect(reveal().getAttribute('data-open')).toBe('false');
	});

	it('click mode toggles on Space', async () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealText: 'Y', revealOn: 'click' }
		});
		const button = container.querySelector('button.xray') as HTMLElement;
		const reveal = () => container.querySelector('.xray__reveal') as HTMLElement;
		await fireEvent.keyDown(button, { key: ' ' });
		expect(reveal().getAttribute('data-open')).toBe('true');
	});

	it('aria-label falls back to text when no ariaLabel prop', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'FALLBACK', revealOn: 'always' }
		});
		const root = container.querySelector('.xray') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('FALLBACK');
	});

	it('aria-label is composed when revealText is set and component is open', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'BEFORE', revealText: 'AFTER', revealOn: 'always' }
		});
		const root = container.querySelector('.xray') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('BEFORE revealed: AFTER');
	});

	it('aria-label uses custom ariaLabel prop when provided', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', ariaLabel: 'Custom label', revealOn: 'always' }
		});
		const root = container.querySelector('.xray') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('Custom label');
	});

	it('includes a visually-hidden SR text span', () => {
		const { container } = render(XrayTextTestHarness, {
			props: { text: 'X', revealOn: 'always' }
		});
		const sr = container.querySelector('.visually-hidden');
		expect(sr).toBeTruthy();
	});

	it('includes dark-mode chrome-token flip block in source', async () => {
		const { readFile } = await import('node:fs/promises');
		const { fileURLToPath } = await import('node:url');
		const { resolve, dirname } = await import('node:path');
		const here = dirname(fileURLToPath(import.meta.url));
		const source = await readFile(resolve(here, 'XrayText.svelte'), 'utf8');
		expect(source).toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
		expect(source).toMatch(/--xray-fg/);
	});

	it('honours prefers-reduced-motion in source', async () => {
		const { readFile } = await import('node:fs/promises');
		const { fileURLToPath } = await import('node:url');
		const { resolve, dirname } = await import('node:path');
		const here = dirname(fileURLToPath(import.meta.url));
		const source = await readFile(resolve(here, 'XrayText.svelte'), 'utf8');
		expect(source).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
	});

	it('builds a unique SVG mask URI per pattern', () => {
		// Build the component twice with different patterns and verify
		// the mask URIs differ — guards against a future refactor that
		// accidentally hardcodes a single pattern.
		const { container: c1 } = render(XrayTextTestHarness, {
			props: { text: 'X', pattern: 'dots', revealOn: 'always' }
		});
		const { container: c2 } = render(XrayTextTestHarness, {
			props: { text: 'X', pattern: 'lines', revealOn: 'always' }
		});
		const uri1 = (c1.querySelector('.xray__base') as HTMLElement).getAttribute('style') ?? '';
		const uri2 = (c2.querySelector('.xray__base') as HTMLElement).getAttribute('style') ?? '';
		expect(uri1).not.toBe(uri2);
	});
});
