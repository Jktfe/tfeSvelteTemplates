/**
 * ============================================================
 * SplitView Tests
 * ============================================================
 *
 * Covers the public contract:
 *  - render with both snippets and the separator role on the splitter
 *  - orientation prop drives layout direction + aria-orientation
 *  - primarySize bindable input drives inline width/height
 *  - minPrimary / maxPrimary clamp via the bound size effect
 *  - collapsed flips primary to its minimum size and toggles back
 *  - keyboard nudging: arrows move size; Home collapses; End restores
 *  - double-click toggles collapse
 *  - pointer-drag updates primarySize
 *  - prefers-color-scheme dark token override is present in CSS
 *
 * The pointer-drag path uses jsdom pointer events (no real
 * coordinates) — we assert the splice of state through the
 * component, not the visual layout, since getBoundingClientRect
 * returns zeros in jsdom.
 * ============================================================
 */

import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import SplitView from './SplitView.svelte';
import SplitViewTestHarness from './SplitViewTestHarness.test.svelte';

describe('SplitView', () => {
	it('renders both panes and a separator', () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 200 } });
		expect(container.querySelector('.pane-primary')).toBeTruthy();
		expect(container.querySelector('.pane-secondary')).toBeTruthy();
		const splitter = container.querySelector('.splitter');
		expect(splitter).toBeTruthy();
		expect(splitter?.getAttribute('role')).toBe('separator');
	});

	it('applies horizontal layout + aria-orientation by default', () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 240 } });
		const root = container.querySelector('.split-view') as HTMLElement;
		expect(root.classList.contains('split-view-horizontal')).toBe(true);
		const splitter = container.querySelector('.splitter') as HTMLElement;
		expect(splitter.getAttribute('aria-orientation')).toBe('horizontal');
	});

	it('applies vertical layout + aria-orientation when orientation="vertical"', () => {
		const { container } = render(SplitViewTestHarness, {
			props: { primarySize: 120, orientation: 'vertical' }
		});
		const root = container.querySelector('.split-view') as HTMLElement;
		expect(root.classList.contains('split-view-vertical')).toBe(true);
		const splitter = container.querySelector('.splitter') as HTMLElement;
		expect(splitter.getAttribute('aria-orientation')).toBe('vertical');
	});

	it('forwards primarySize to the primary pane as a pixel width when horizontal', () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 333 } });
		const primary = container.querySelector('.pane-primary') as HTMLElement;
		expect(primary.getAttribute('style')).toContain('width: 333px');
	});

	it('forwards primarySize as a pixel height when vertical', () => {
		const { container } = render(SplitViewTestHarness, {
			props: { primarySize: 88, orientation: 'vertical' }
		});
		const primary = container.querySelector('.pane-primary') as HTMLElement;
		expect(primary.getAttribute('style')).toContain('height: 88px');
	});

	it('exposes aria-valuemin / aria-valuemax / aria-valuenow on the splitter', () => {
		const { container } = render(SplitViewTestHarness, {
			props: { primarySize: 200, minPrimary: 100, maxPrimary: 600 }
		});
		const splitter = container.querySelector('.splitter') as HTMLElement;
		expect(splitter.getAttribute('aria-valuemin')).toBe('100');
		expect(splitter.getAttribute('aria-valuemax')).toBe('600');
		expect(splitter.getAttribute('aria-valuenow')).toBe('200');
	});

	it('collapses the primary pane to the minimum when collapsed=true', () => {
		const { container } = render(SplitViewTestHarness, {
			props: { primarySize: 300, minPrimary: 80, collapsed: true }
		});
		const primary = container.querySelector('.pane-primary') as HTMLElement;
		expect(primary.getAttribute('style')).toContain('width: 80px');
		expect(primary.getAttribute('data-collapsed')).toBe('true');
	});

	it('ArrowRight on the splitter increases primarySize', async () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 200 } });
		const splitter = container.querySelector('.splitter') as HTMLElement;
		await fireEvent.keyDown(splitter, { key: 'ArrowRight' });
		const primary = container.querySelector('.pane-primary') as HTMLElement;
		expect(primary.getAttribute('style')).toContain('width: 216px');
	});

	it('ArrowLeft on the splitter decreases primarySize', async () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 200 } });
		const splitter = container.querySelector('.splitter') as HTMLElement;
		await fireEvent.keyDown(splitter, { key: 'ArrowLeft' });
		const primary = container.querySelector('.pane-primary') as HTMLElement;
		expect(primary.getAttribute('style')).toContain('width: 184px');
	});

	it('Home collapses the primary pane; End restores the last user size', async () => {
		const { container } = render(SplitViewTestHarness, {
			props: { primarySize: 240, minPrimary: 80 }
		});
		const splitter = container.querySelector('.splitter') as HTMLElement;
		const primary = () => container.querySelector('.pane-primary') as HTMLElement;

		await fireEvent.keyDown(splitter, { key: 'Home' });
		expect(primary().getAttribute('style')).toContain('width: 80px');
		expect(primary().getAttribute('data-collapsed')).toBe('true');

		await fireEvent.keyDown(splitter, { key: 'End' });
		expect(primary().getAttribute('data-collapsed')).toBe('false');
		expect(primary().getAttribute('style')).toContain('width: 240px');
	});

	it('Enter toggles collapsed on the splitter', async () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 240 } });
		const splitter = container.querySelector('.splitter') as HTMLElement;
		const primary = () => container.querySelector('.pane-primary') as HTMLElement;

		await fireEvent.keyDown(splitter, { key: 'Enter' });
		expect(primary().getAttribute('data-collapsed')).toBe('true');

		await fireEvent.keyDown(splitter, { key: 'Enter' });
		expect(primary().getAttribute('data-collapsed')).toBe('false');
	});

	it('double-click on the splitter toggles collapsed', async () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 240 } });
		const splitter = container.querySelector('.splitter') as HTMLElement;
		const primary = () => container.querySelector('.pane-primary') as HTMLElement;

		await fireEvent.dblClick(splitter);
		expect(primary().getAttribute('data-collapsed')).toBe('true');

		await fireEvent.dblClick(splitter);
		expect(primary().getAttribute('data-collapsed')).toBe('false');
	});

	it('pointer-down + pointer-move + pointer-up on the splitter updates primarySize', async () => {
		const { container } = render(SplitViewTestHarness, { props: { primarySize: 200 } });
		const splitter = container.querySelector('.splitter') as HTMLElement & {
			setPointerCapture?: (id: number) => void;
			releasePointerCapture?: (id: number) => void;
		};

		// jsdom / happy-dom don't implement pointer-capture methods. Stub them
		// so the component's drag handlers can run end-to-end without throwing.
		splitter.setPointerCapture = () => {};
		splitter.releasePointerCapture = () => {};

		await fireEvent.pointerDown(splitter, { pointerId: 1, button: 0, clientX: 0 });
		await fireEvent.pointerMove(splitter, { pointerId: 1, clientX: 275 });
		await fireEvent.pointerUp(splitter, { pointerId: 1 });

		const primary = container.querySelector('.pane-primary') as HTMLElement;
		// jsdom's getBoundingClientRect returns zeros, so sizeFromPointer resolves
		// to clientX - 0 = clientX itself. We assert that the pointer move drove
		// the size to that raw value (clamped, but 275 is within default bounds).
		expect(primary.getAttribute('style')).toContain('width: 275px');
	});

	it('includes a dark-mode token override block', async () => {
		// The CSS is in a scoped <style> block that's not always discoverable
		// through document.styleSheets in jsdom. The most reliable check is to
		// read the component source and look for the dark-mode rule — that
		// catches both an accidental removal of the block and a regression
		// where the token name gets renamed.
		const { readFile } = await import('node:fs/promises');
		const { fileURLToPath } = await import('node:url');
		const { resolve, dirname } = await import('node:path');
		const here = dirname(fileURLToPath(import.meta.url));
		const source = await readFile(resolve(here, 'SplitView.svelte'), 'utf8');
		expect(source).toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
		expect(source).toMatch(/--sv-bg/);
	});
});
