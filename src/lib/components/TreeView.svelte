<!-- TreeView shows nested lists. Pass {nodes} and add checkboxes to tick whole branches. No packages needed. -->
<script lang="ts" module>
	export interface TreeNode {
		id: string;
		label: string;
		children?: TreeNode[];
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';

	interface Props {
		nodes?: TreeNode[];
		checkboxes?: boolean;
		expanded?: Set<string>;
		selected?: Set<string>;
		defaultExpandAll?: boolean;
		label?: string;
		onselect?: (id: string, state: boolean) => void;
	}

	let {
		nodes = [], checkboxes = false, defaultExpandAll = false, label = 'Tree',
		expanded = $bindable(new SvelteSet<string>()),
		selected = $bindable(new SvelteSet<string>()), onselect
	}: Props = $props();

	type Row = {
		id: string;
		label: string;
		level: number;
		position: number;
		size: number;
		parent: Row | null;
		open: boolean | undefined;
		first: number;
		total: number;
		ticked: number;
	};

	// Only seed the open IDs once, before the server or browser draws its first row.
	untrack(() => {
		if (!defaultExpandAll || expanded.size) return;
		const open = new SvelteSet<string>();
		const pending = [...nodes];
		for (const node of pending) {
			if (!node.children?.length) continue;
			open.add(node.id);
			pending.push(...node.children);
		}
		expanded = open;
	});

	// Walk in display order. Each branch owns a consecutive slice of the leaf IDs,
	// including hidden leaves, so closing a branch never changes its tick.
	const plan = $derived.by(() => {
		const rows: Row[] = [];
		const leaves: string[] = [];

		function visit(list: TreeNode[], parent: Row | null, visible: boolean) {
			list.forEach(({ id, label, children }, index) => {
				const row: Row = {
					id, label, parent, level: (parent?.level ?? 0) + 1,
					position: index + 1, size: list.length,
					open: children?.length ? expanded.has(id) : undefined,
					first: leaves.length, total: 0, ticked: 0
				};
				if (visible) rows.push(row);
				if (children?.length) {
					visit(children, row, visible && expanded.has(id));
				} else {
					leaves.push(id);
					row.ticked = selected.has(id) ? 1 : 0;
				}
				row.total = leaves.length - row.first;
				if (parent) parent.ticked += row.ticked;
			});
		}
		visit(nodes, null, true);
		return { rows, leaves };
	});

	let tree: HTMLDivElement;
	let active = $state<string | null>(null);
	let previous: Row[] = [];
	function focus(row?: Row) {
		if (!row) return;
		const index = plan.rows.findIndex(item => item.id === row.id);
		(tree.children[index] as HTMLElement)?.focus();
	}

	function nearest(rows: Row[]) {
		const index = previous.findIndex(row => row.id === active);
		if (index < 0) return rows[0];
		for (let parent = previous[index].parent; parent; parent = parent.parent) {
			const id = parent.id;
			const current = rows.find(row => row.id === id);
			if (current?.open === false) return current;
		}
		return rows[Math.min(index, rows.length - 1)];
	}

	$effect.pre(() => {
		const { rows } = plan;
		// Recover the enclosing branch after collapse, or the nearest surviving neighbour
		// after removal. Never pull focus back from another control.
		if (!rows.some(row => row.id === active)) {
			const next = nearest(rows);
			active = next?.id ?? null;
			if (tree?.contains(document.activeElement)) {
				void tick().then(() => {
					if (document.activeElement === document.body || tree.contains(document.activeElement)) {
						if (next) focus(next);
						else tree.focus();
					}
				});
			}
		}
		previous = rows;
	});

	function toggle(row: Row) {
		const next = new SvelteSet(expanded);
		if (row.open) next.delete(row.id);
		else next.add(row.id);
		expanded = next;
	}

	function activate(row: Row) {
		if (!checkboxes) {
			if (row.open !== undefined) toggle(row);
			else onselect?.(row.id, true);
			return;
		}
		const check = row.ticked < row.total;
		const next = new SvelteSet(selected);
		for (const id of plan.leaves.slice(row.first, row.first + row.total)) {
			if (check) next.add(id);
			else next.delete(id);
		}
		selected = next;
		onselect?.(row.id, check);
	}

	function navigate(event: KeyboardEvent, row: Row, index: number) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const { rows } = plan;
		switch (event.key) {
			case 'ArrowDown': focus(rows[index + 1]); break;
			case 'ArrowUp': focus(rows[index - 1]); break;
			case 'Home': focus(rows[0]); break;
			case 'End': focus(rows.at(-1)); break;
			case 'ArrowRight':
				if (row.open === false) toggle(row);
				else if (row.open) focus(rows[index + 1]);
				break;
			case 'ArrowLeft':
				if (row.open) toggle(row);
				else if (row.parent) focus(row.parent);
				break;
			case 'Enter':
			case ' ': activate(row); break;
			default:
				if (event.key.length !== 1 || event.isComposing) return;
				for (let step = 1; step <= rows.length; step++) {
					const match = rows[(index + step) % rows.length];
					if (match.label.toLowerCase().startsWith(event.key.toLowerCase())) {
						focus(match);
						break;
					}
				}
		}
		event.preventDefault();
	}
</script>

<div class="tree" bind:this={tree} role="tree" aria-label={label}
	aria-multiselectable={checkboxes || undefined} tabindex={plan.rows.length ? undefined : -1}>
	{#each plan.rows as row, i (row.id)}
		<div class="tree-row" role="treeitem" data-tree-id={row.id}
			aria-level={row.level} aria-posinset={row.position} aria-setsize={row.size}
			aria-expanded={row.open} aria-selected={checkboxes ? undefined : active === row.id}
			aria-checked={checkboxes ? row.ticked === row.total ? true : row.ticked ? 'mixed' : false : undefined}
			tabindex={active === row.id ? 0 : -1} style:--depth={row.level - 1}
			onfocus={() => active = row.id}
			onkeydown={event => navigate(event, row, i)}
			onclick={event => {
				event.currentTarget.focus();
				if (row.open !== undefined && (event.target as Element).closest('.arrow')) toggle(row);
				else activate(row);
			}}>
			<span class="arrow" aria-hidden="true">{row.open === undefined ? '' : row.open ? '▼' : '▶'}</span>
			{#if checkboxes}
				<span class="box" aria-hidden="true">{row.ticked === row.total ? '✓' : row.ticked ? '−' : ''}</span>
			{/if}
			<span class="tree-label">{row.label}</span>
		</div>
	{:else}
		<p>No items to display.</p>
	{/each}
</div>

<style>
	.tree {
		color-scheme: light dark;
		background: light-dark(#fff, #111827);
		color: light-dark(#1f2933, #e5e9f0);
		--ink: light-dark(#1d4ed8, #93c5fd);
		line-height: 1.4;
	}
	:global([data-theme='light']) .tree { color-scheme: light; }
	:global([data-theme='dark']) .tree { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .tree { color-scheme: light; }
	.tree-row {
		display: flex;
		align-items: center;
		padding-inline: min(calc(var(--depth) * 1rem), calc(var(--depth) * 4%), 24%) 4px;
		min-height: 44px;
		border-radius: 6px;
		cursor: pointer;
		user-select: none;
	}
	@media (hover: hover) {
		.tree-row:hover { background: light-dark(#eff6ff, #203653); }
	}
	.tree-row:focus-visible, .tree-row[aria-selected='true'] {
		background: light-dark(#eff6ff, #203653);
	}
	.tree-row:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
	.arrow { display: grid; place-items: center; flex: 0 0 44px; align-self: stretch; font-size: 0.9em; color: var(--ink); }
	.box {
		display: grid;
		place-items: center;
		flex: 0 0 1em;
		height: 1em;
		border: 2px solid var(--ink);
		border-radius: 4px;
		margin-inline-end: 8px;
		font-weight: bold;
		line-height: 1;
	}
	[aria-checked='true'] .box, [aria-checked='mixed'] .box {
		background: var(--ink);
		color: light-dark(white, #111827);
	}
	.tree-label { min-width: 0; overflow-wrap: anywhere; padding-block: 5px; }
</style>
