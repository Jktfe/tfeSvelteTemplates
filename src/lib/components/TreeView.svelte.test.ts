/**
 * ============================================================
 * TreeView Tests
 * ============================================================
 *
 * Verifies the ARIA tree wiring (role=tree/treeitem, aria-level,
 * aria-expanded), roving tabindex (a single tab stop), expand/collapse on
 * click, keyboard activation, and the tri-state checkbox cascade (a leaf
 * tick bubbles a branch to indeterminate; toggling a branch checks all
 * leaves beneath it).
 * ============================================================
 */

import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import TreeView from './TreeView.svelte';

const nodes = [
	{
		id: 'src',
		label: 'src',
		children: [
			{ id: 'app', label: 'app.ts' },
			{ id: 'utils', label: 'utils.ts' }
		]
	},
	{ id: 'readme', label: 'README.md' }
];

describe('TreeView', () => {
	it('renders a tree with treeitems', () => {
		render(TreeView, { props: { nodes, defaultExpandAll: true } });
		expect(screen.getByRole('tree')).toBeTruthy();
		// 2 top-level + 2 children = 4 treeitems when fully expanded
		expect(screen.getAllByRole('treeitem')).toHaveLength(4);
	});

	it('branch treeitems carry aria-expanded; leaves do not', () => {
		render(TreeView, { props: { nodes, defaultExpandAll: true } });
		const srcItem = screen.getByRole('treeitem', { name: /src/ });
		expect(srcItem.getAttribute('aria-expanded')).toBe('true');
		const readme = screen.getByRole('treeitem', { name: /README/ });
		expect(readme.hasAttribute('aria-expanded')).toBe(false);
	});

	it('exposes aria-level reflecting depth', () => {
		const { container } = render(TreeView, { props: { nodes, defaultExpandAll: true } });
		const srcLi = container.querySelector('[data-tree-id="src"]')!.closest('[role="treeitem"]')!;
		const appLi = container.querySelector('[data-tree-id="app"]')!.closest('[role="treeitem"]')!;
		expect(srcLi.getAttribute('aria-level')).toBe('1');
		expect(appLi.getAttribute('aria-level')).toBe('2');
	});

	it('uses a single tab stop (roving tabindex)', () => {
		const { container } = render(TreeView, { props: { nodes, defaultExpandAll: true } });
		const stops = container.querySelectorAll('[data-tree-id][tabindex="0"]');
		expect(stops).toHaveLength(1);
	});

	it('collapsed branch hides its children', () => {
		render(TreeView, { props: { nodes } });
		// Not expanded by default -> children absent from the DOM
		expect(screen.queryByText('app.ts')).toBeNull();
		expect(screen.getByText('src')).toBeTruthy();
	});

	it('clicking a branch expands it', async () => {
		const user = userEvent.setup();
		render(TreeView, { props: { nodes } });
		await user.click(screen.getByText('src'));
		expect(screen.getByText('app.ts')).toBeTruthy();
		expect(screen.getByRole('treeitem', { name: /src/ }).getAttribute('aria-expanded')).toBe('true');
	});

	it('ArrowRight expands a collapsed branch', async () => {
		const user = userEvent.setup();
		const { container } = render(TreeView, { props: { nodes } });
		const srcRow = container.querySelector<HTMLElement>('[data-tree-id="src"]')!;
		srcRow.focus();
		await user.keyboard('{ArrowRight}');
		expect(screen.getByRole('treeitem', { name: /src/ }).getAttribute('aria-expanded')).toBe('true');
	});

	it('tri-state: ticking one child leaves the parent indeterminate', async () => {
		const user = userEvent.setup();
		render(TreeView, { props: { nodes, checkboxes: true, defaultExpandAll: true } });
		await user.click(screen.getByText('app.ts'));
		const srcItem = screen.getByRole('treeitem', { name: /src/ });
		expect(srcItem.getAttribute('aria-checked')).toBe('mixed');
	});

	it('tri-state: ticking a branch checks all its leaves', async () => {
		const user = userEvent.setup();
		const { container } = render(TreeView, {
			props: { nodes, checkboxes: true, defaultExpandAll: true }
		});
		await user.click(screen.getByText('src'));
		const srcLi = container.querySelector('[data-tree-id="src"]')!.closest('[role="treeitem"]')!;
		const appLi = container.querySelector('[data-tree-id="app"]')!.closest('[role="treeitem"]')!;
		const utilsLi = container
			.querySelector('[data-tree-id="utils"]')!
			.closest('[role="treeitem"]')!;
		// Branch is fully checked, and so are both leaves beneath it.
		expect(srcLi.getAttribute('aria-checked')).toBe('true');
		expect(appLi.getAttribute('aria-checked')).toBe('true');
		expect(utilsLi.getAttribute('aria-checked')).toBe('true');
	});

	it('renders an empty-state message when there are no nodes', () => {
		render(TreeView, { props: { nodes: [] } });
		expect(screen.getByText(/No items to display/i)).toBeTruthy();
	});
});

it('reports sibling position and remembers a partial choice behind a closed branch', async () => {
	const user = userEvent.setup();
	render(TreeView, { props: { nodes, checkboxes: true, defaultExpandAll: true } });
	const app = screen.getByRole('treeitem', { name: 'app.ts' });
	expect(app.getAttribute('aria-posinset')).toBe('1');
	expect(app.getAttribute('aria-setsize')).toBe('2');
	await user.click(app);
	await user.keyboard('{ArrowLeft}{ArrowLeft}');
	const src = screen.getByRole('treeitem', { name: 'src' });
	expect(document.activeElement).toBe(src);
	expect(src.getAttribute('aria-expanded')).toBe('false');
	expect(src.getAttribute('aria-checked')).toBe('mixed');
	await user.keyboard(' ');
	expect(src.getAttribute('aria-checked')).toBe('true');
	await user.keyboard('{ArrowRight}{ArrowRight}');
	expect(document.activeElement?.getAttribute('aria-checked')).toBe('true');
});

it('returns focus to a closing parent and a neighbour after removal', async () => {
	const { rerender } = render(TreeView, { props: { nodes, expanded: new Set(['src']) } });
	screen.getByText('utils.ts').closest<HTMLElement>('[role=treeitem]')!.focus();
	await rerender({ nodes, expanded: new Set() });
	expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: 'src' }));
	await rerender({ nodes: nodes.slice(1) });
	expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: 'README.md' }));
});

it('cycles by initial and skips hidden matches', async () => {
	const user = userEvent.setup();
	render(TreeView, { props: { nodes: [...nodes, { id: 'r', label: 'Report' }] } });
	await user.tab();
	await user.keyboard('arrr');
	expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: 'README.md' }));
});

it('keeps focus near a removed child without stealing it from elsewhere', async () => {
	// Only the list changes, as on a real page. `rerender` would swap every setting at once, and then
	// Svelte 5.55.6 and later forget which branches are open (github.com/sveltejs/svelte/issues/20036).
	let list = $state(nodes);
	render(TreeView, { props: { defaultExpandAll: true, get nodes() { return list; } } });
	screen.getByRole('treeitem', { name: 'app.ts' }).focus();
	list = [{ ...nodes[0], children: nodes[0].children!.slice(1) }, nodes[1]];
	await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: 'utils.ts' })));
	expect(screen.getByRole('treeitem', { name: 'src' })).toHaveAttribute('aria-expanded', 'true');
	const outside = document.createElement('button');
	document.body.append(outside);
	outside.focus();
	list = [];
	await waitFor(() => expect(screen.queryByRole('treeitem')).toBeNull());
	await new Promise((later) => setTimeout(later)); // Long enough for it to take the keyboard, if it was going to.
	expect(document.activeElement).toBe(outside);
	outside.remove();
});

it('reports tick changes and plain leaf choices, never expansion', async () => {
	const user = userEvent.setup();
	const events: string[] = [];
	const onselect = (id: string, state: boolean) => events.push(id + String(state));
	const { rerender } = render(TreeView, { props: { nodes, onselect } });
	await user.click(screen.getByText('src'));
	await user.click(screen.getByText('app.ts'));
	expect(events).toEqual(['apptrue']);
	await rerender({ nodes, onselect, checkboxes: true });
	await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowRight}');
	expect(events).toEqual(['apptrue']);
	await user.keyboard(' ');
	expect(events).toEqual(['apptrue', 'srctrue']);
});
