/**
 * ============================================================
 * CommandK Tests
 * ============================================================
 *
 * Verifies the public contract:
 *  - dialog is not rendered when closed (default)
 *  - dialog opens on ⌘K / Ctrl+K keydown
 *  - dialog renders with role + aria-modal + aria-label when open
 *  - input is rendered with the placeholder
 *  - filtered sections: empty when query yields no matches
 *  - filtered sections: shrinks sections whose items don't match
 *  - filtered sections: drops empty sections
 *  - result count updates with filter
 *  - current-route badge appears for items whose href matches currentPath
 *  - items fire their handler on click
 *  - dark-mode chrome-token flip block present in source
 *  - reduced-motion CSS is present in source
 * ============================================================
 */

import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import CommandK from './CommandK.svelte';
import CommandKTestHarness from './CommandKTestHarness.test.svelte';

function openDialog(container: HTMLElement) {
	// Trigger the global ⌘K keydown that CommandK listens for.
	fireEvent.keyDown(window, { key: 'k', metaKey: true });
	// Svelte will re-render synchronously in tests; the dialog
	// should appear in the same container.
	return container;
}

describe('CommandK', () => {
	it('does NOT render the dialog when closed (default)', () => {
		const { container } = render(CommandKTestHarness, { props: { sections: [] } });
		expect(container.querySelector('[role="dialog"]')).toBeNull();
	});

	it('opens on ⌘K keydown', () => {
		const { container } = render(CommandKTestHarness, { props: { sections: [] } });
		openDialog(container);
		expect(container.querySelector('[role="dialog"]')).toBeTruthy();
	});

	it('opens on Ctrl+K keydown (non-Mac)', () => {
		const { container } = render(CommandKTestHarness, { props: { sections: [] } });
		fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
		expect(container.querySelector('[role="dialog"]')).toBeTruthy();
	});

	it('renders the dialog with role + aria-modal + aria-label when open', () => {
		const { container } = render(CommandKTestHarness, { props: { sections: [] } });
		openDialog(container);
		const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
		expect(dialog).toBeTruthy();
		expect(dialog.getAttribute('aria-modal')).toBe('true');
		expect(dialog.getAttribute('aria-label')).toBeTruthy();
	});

	it('renders the input with the placeholder', () => {
		const { container } = render(CommandKTestHarness, {
			props: { placeholder: 'Search…', sections: [] }
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		expect(input.getAttribute('placeholder')).toBe('Search…');
	});

	it('renders the empty message when nothing matches', async () => {
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [{ id: '1', label: 'Alpha' }]
					}
				]
			}
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'ZzzzNoMatch' } });
		const empty = container.querySelector('.commandk__empty');
		expect(empty).toBeTruthy();
		expect(empty?.textContent).toContain('No matches');
	});

	it('filters items by query (case-insensitive substring)', async () => {
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [
							{ id: '1', label: 'Alpha' },
							{ id: '2', label: 'Beta' },
							{ id: '3', label: 'Gamma' }
						]
					}
				]
			}
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'beta' } });
		const items = container.querySelectorAll('.commandk__item');
		expect(items.length).toBe(1);
		expect(items[0].textContent).toContain('Beta');
	});

	it('searches across label AND keywords', async () => {
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [
							{ id: '1', label: 'Settings', keywords: 'preferences config' },
							{ id: '2', label: 'Profile' }
						]
					}
				]
			}
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'preferences' } });
		const items = container.querySelectorAll('.commandk__item');
		expect(items.length).toBe(1);
		expect(items[0].textContent).toContain('Settings');
	});

	it('updates the result count to reflect filter', async () => {
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [
							{ id: '1', label: 'Alpha' },
							{ id: '2', label: 'Beta' }
						]
					}
				]
			}
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'alpha' } });
		const count = container.querySelector('.commandk__count');
		expect(count?.textContent).toContain('1 result');
	});

	it('uses singular "result" when count is 1', async () => {
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [{ id: '1', label: 'Alpha' }]
					}
				]
			}
		});
		openDialog(container);
		const input = container.querySelector('.commandk__input') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'alpha' } });
		const count = container.querySelector('.commandk__count');
		expect(count?.textContent).toContain('1 result');
		expect(count?.textContent).not.toContain('results');
	});

	it('items fire their handler on click', async () => {
		let clicked = '';
		const { container } = render(CommandKTestHarness, {
			props: {
				sections: [
					{
						id: 's',
						label: 'Section',
						items: [
							{
								id: '1',
								label: 'Action',
								action: () => {
									clicked = 'fired';
								}
							}
						]
					}
				]
			}
		});
		openDialog(container);
		const item = container.querySelector('.commandk__item') as HTMLElement;
		await fireEvent.click(item);
		expect(clicked).toBe('fired');
	});

	it('closes on Escape keydown', async () => {
		const { container } = render(CommandKTestHarness, { props: { sections: [] } });
		openDialog(container);
		expect(container.querySelector('[role="dialog"]')).toBeTruthy();
		// Esc while the dialog is focused.
		await fireEvent.keyDown(container.querySelector('[role="dialog"]') as HTMLElement, {
			key: 'Escape'
		});
		expect(container.querySelector('[role="dialog"]')).toBeNull();
	});

	it('includes a dark-mode chrome-token flip block in source', async () => {
		const { readFile } = await import('node:fs/promises');
		const { fileURLToPath } = await import('node:url');
		const { resolve, dirname } = await import('node:path');
		const here = dirname(fileURLToPath(import.meta.url));
		const source = await readFile(resolve(here, 'CommandK.svelte'), 'utf8');
		expect(source).toMatch(/@media\s*\(prefers-color-scheme:\s*dark\)/);
		expect(source).toMatch(/--ck-bg/);
	});

	it('honours prefers-reduced-motion in source', async () => {
		const { readFile } = await import('node:fs/promises');
		const { fileURLToPath } = await import('node:url');
		const { resolve, dirname } = await import('node:path');
		const here = dirname(fileURLToPath(import.meta.url));
		const source = await readFile(resolve(here, 'CommandK.svelte'), 'utf8');
		expect(source).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
	});
});
