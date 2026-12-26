<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ContextMenu, { type ContextMenuItem } from '$lib/components/ContextMenu.svelte';

	const shell = catalogShellPropsForSlug('/contextmenu')!;

	let lastSelected = $state<string | null>(null);
	let selectionLog = $state<Array<{ id: string; at: string }>>([]);

	function record(id: string) {
		lastSelected = id;
		const at = new Date().toLocaleTimeString();
		selectionLog = [{ id, at }, ...selectionLog].slice(0, 5);
	}

	const fileItems: ContextMenuItem[] = [
		{ id: 'open', label: 'Open', shortcut: '⌘O' },
		{ id: 'rename', label: 'Rename', shortcut: '⏎' },
		{ id: 'duplicate', label: 'Duplicate', shortcut: '⌘D' },
		{ type: 'divider' },
		{ id: 'share', label: 'Share…', shortcut: '⇧⌘S' },
		{ id: 'export', label: 'Export', disabled: true },
		{ type: 'divider' },
		{ id: 'delete', label: 'Move to Trash', shortcut: '⌫', danger: true }
	];

	const minimalItems: ContextMenuItem[] = [
		{ id: 'cut', label: 'Cut' },
		{ id: 'copy', label: 'Copy' },
		{ id: 'paste', label: 'Paste' }
	];

	const dangerItems: ContextMenuItem[] = [
		{ id: 'restore', label: 'Restore from Trash' },
		{ id: 'preview', label: 'Preview' },
		{ type: 'divider' },
		{ id: 'permadelete', label: 'Delete Permanently', danger: true }
	];

	const cornerItems: ContextMenuItem[] = [
		{ id: 'view-details', label: 'View details', shortcut: '⌘I' },
		{ id: 'rename-corner', label: 'Rename', shortcut: '⏎' },
		{ id: 'tag', label: 'Add tag…' },
		{ type: 'divider' },
		{ id: 'archive', label: 'Archive' },
		{ id: 'delete-corner', label: 'Delete', shortcut: '⌫', danger: true }
	];

	// We need the trigger element so the synthetic Shift+F10 lands on the right
	// node — focus first, then dispatch the keydown event the component listens for.
	let programmaticRow = $state<HTMLDivElement>();
	const programmaticTrigger = $derived(programmaticRow?.querySelector<HTMLElement>('.programmatic-trigger'));

	function fireShiftF10() {
		if (!programmaticTrigger) return;
		// Focus the trigger so the keydown is delivered to a focused element,
		// matching how a real keyboard user would open the menu.
		programmaticTrigger.focus();
		const event = new KeyboardEvent('keydown', {
			key: 'F10',
			code: 'F10',
			shiftKey: true,
			bubbles: true,
			cancelable: true
		});
		programmaticTrigger.dispatchEvent(event);
	}

	/** Fine line drawings, 48 wide and 48 high. */
	const drawings = {
		paper: 'M12 5h16l9 9v29H12zM28 5v9h9M18 22h13M18 29h13M18 36h8',
		bin: 'M9 13h30M19 13V8h10v5M13 13l2 30h18l2-30M20 20l1 16M28 20l-1 16',
		keys: 'M4 14h40v21H4zM10 20h2M17 20h2M24 20h2M31 20h2M38 20h1M10 25h2M17 25h2M24 25h2M31 25h2M38 25h1M15 30h18',
		pin: 'M24 44C15 32 11 26 11 18a13 13 0 0 1 26 0c0 8-4 14-13 26ZM29 18a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z'
	};

	const codeExplanation =
		'ContextMenu uses an automatic HTML popover to sit above clipped ancestors and dismiss on outside click or Escape. An invisible CSS anchor puts it at the right-click or beside the tap or keyboard trigger and CSS flips it at screen edges. Browsers without anchors show a bottom tray; browsers without popovers expand the menu below the trigger. Svelte moves focus and handles menu navigation.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#snippet drawing(name: keyof typeof drawings)}
	<svg class="file-icon" viewBox="0 0 48 48" aria-hidden="true"><path d={drawings[name]} /></svg>
{/snippet}

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Keyboard', 'A11y', 'Pointer', 'Native popover', 'Anchor positioning']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="ctx-demo">
			<section>
				<h3>Right-click a file row</h3>
				<p class="note">
					Right-click or tap the row, or focus it and press <kbd>Shift</kbd>+<kbd>F10</kbd>. Use
					<kbd>↑</kbd>/<kbd>↓</kbd> to navigate, <kbd>Enter</kbd> to select, <kbd>Esc</kbd> to close.
				</p>
				<div class="surface">
					<ContextMenu items={fileItems} onSelect={record} ariaLabel="File actions">
						<div class="file-row">
							{@render drawing('paper')}
							<span class="file-name">Quarterly-Report.pdf</span>
							<span class="file-meta">2.4 MB · 2 days ago</span>
						</div>
					</ContextMenu>
				</div>
			</section>

			<section>
				<h3>Minimal menu</h3>
				<p class="note">Three items, no dividers, no shortcuts.</p>
				<div class="surface">
					<ContextMenu items={minimalItems} onSelect={record} ariaLabel="Edit actions">
						<div class="text-block">
							Right-click anywhere in this paragraph to open a minimal three-item menu. The default
							browser menu is suppressed so you only see the custom one.
						</div>
					</ContextMenu>
				</div>
			</section>

			<section>
				<h3>Danger styling</h3>
				<p class="note">
					Items with <code>danger: true</code> render in red so destructive choices read at a glance.
				</p>
				<div class="surface">
					<ContextMenu items={dangerItems} onSelect={record} ariaLabel="Trash actions">
						<div class="trash-row">
							{@render drawing('bin')}
							<span class="file-name">my-novel.txt</span>
							<span class="file-meta">Thrown away 9 times</span>
						</div>
					</ContextMenu>
				</div>
			</section>

			<section>
				<h3>Programmatic Shift+F10 trigger</h3>
				<p class="note">
					Clicking the button below focuses the row and dispatches a synthetic
					<kbd>Shift</kbd>+<kbd>F10</kbd> keyboard event — the same path screen-reader users take to open a menu.
				</p>
				<div class="surface programmatic-row" bind:this={programmaticRow}>
					<ContextMenu items={fileItems} onSelect={record} ariaLabel="Programmatic file actions" class="programmatic-trigger">
						<div class="file-row">
							{@render drawing('keys')}
							<span class="file-name">keyboard-only.txt</span>
							<span class="file-meta">Focusable trigger</span>
						</div>
					</ContextMenu>
					<button class="trigger-btn" disabled={!programmaticTrigger} onclick={fireShiftF10}>
						Open via Shift+F10
					</button>
				</div>
			</section>

			<section>
				<h3>Viewport-edge clamping</h3>
				<p class="note">
					The trigger sits in a clipped box. The native popover escapes the box, and CSS tries opening in the opposite direction if there is not enough room.
				</p>
				<div class="clamp-stage">
					<div class="clamp-anchor">
						<ContextMenu
							items={cornerItems}
							onSelect={record}
							ariaLabel="Corner item actions"
						>
							<div class="corner-tile">
								{@render drawing('pin')}
								<span>Right-click here</span>
							</div>
						</ContextMenu>
					</div>
				</div>
			</section>

			<div class="readout">
				{#if lastSelected}
					<span>Last selected: <code>{lastSelected}</code></span>
				{:else}
					<span>Right-click or tap any target above to start.</span>
				{/if}
				{#if selectionLog.length > 0}
					<ul class="log">
						{#each selectionLog as entry (entry.at + entry.id)}
							<li>
								<code>{entry.id}</code>
								<span class="log-time">@ {entry.at}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>items</code></td>
					<td><code>ContextMenuItem[]</code></td>
					<td>—</td>
					<td>Required. Either <code>{'{ id, label, shortcut?, disabled?, danger? }'}</code> or <code>{'{ type: "divider" }'}</code>.</td>
				</tr>
				<tr>
					<td><code>onSelect</code></td>
					<td><code>(id) =&gt; void</code></td>
					<td>—</td>
					<td>Fires when an item is activated.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Context menu'</code></td>
					<td>Menu label for assistive tech.</td>
				</tr>
				<tr>
					<td><code>disabled</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Ignore right-click and keyboard activators on the trigger.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>The trigger element(s) to wrap.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ctx-demo {
		display: grid;
		gap: 2rem;
	}

	.ctx-demo h3 {
		font: 400 1.25rem/1.3 Georgia, serif;
		margin: 0 0 0.45rem;
		color: var(--fg-1);
	}

	.note {
		margin: 0 0 0.85rem;
		color: var(--fg-2);
		font-size: 0.88rem;
		line-height: 1.55;
	}

	.note code,
	.readout code {
		background: var(--surface-2, var(--surface));
		padding: 0.1rem 0.35rem;
		border-radius: 0.25rem;
		font-size: 0.875em;
	}

	.note kbd {
		font-family: 'Fira Code', monospace;
		background: var(--surface-2, var(--surface));
		border: 1px solid var(--border);
		border-bottom-width: 2px;
		padding: 0.1em 0.45em;
		border-radius: 4px;
		font-size: 0.85em;
	}

	.surface {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		padding: 1.25rem;
		display: flex;
		justify-content: center;
	}

	.file-row,
	.trash-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: var(--surface-2, var(--surface));
		border: 1px solid var(--border);
		border-radius: 8px;
		width: min(320px, 100%);
		box-sizing: border-box;
		flex-wrap: wrap;
		cursor: context-menu;
	}

	.file-icon {
		flex: none;
		width: 2rem;
		fill: none;
		stroke: #a87b2d;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.file-name {
		min-width: 0;
		overflow-wrap: anywhere;
		font-weight: 500;
		color: var(--fg-1);
	}

	.file-meta {
		flex: 1 1 7rem;
		min-width: 0;
		text-align: right;
		color: var(--fg-2);
		font-size: 0.85rem;
	}

	.text-block {
		max-width: 520px;
		padding: 1rem 1.25rem;
		background: var(--surface-2, var(--surface));
		border: 1px solid var(--border);
		border-radius: 8px;
		color: var(--fg-1);
		line-height: 1.55;
		font-size: 0.95rem;
		cursor: context-menu;
	}

	.readout {
		padding: 1rem 1.25rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		font-size: 0.9rem;
		color: var(--fg-2);
	}

	.log {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.log-time {
		color: var(--fg-2);
		font-size: 0.85em;
		margin-left: 0.5rem;
	}

	.programmatic-row {
		flex-direction: column;
		gap: 0.85rem;
	}

	.trigger-btn {
		padding: 0.45rem 0.9rem;
		font-size: 0.85rem;
		font-weight: 500;
		color: #f4f1ea;
		background: #10151f;
		border: 1px solid #a87b2d;
		border-radius: 6px;
		cursor: pointer;
	}

	.trigger-btn:hover {
		border-color: #d9b45b;
	}

	/* Deliberately clip this box to show that the popover escapes it. */
	.clamp-stage {
		position: relative;
		min-height: 280px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		overflow: hidden;
	}

	.clamp-anchor {
		position: absolute;
		bottom: 0.85rem;
		right: 0.85rem;
	}

	/* The oldest fallback expands in flow, so give it room inside this demo. */
	@supports not selector(:popover-open) {
		.clamp-anchor { position: static; padding: 0.85rem; }
	}

	.corner-tile {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 0.95rem;
		background: var(--surface-2, var(--surface));
		border: 1px solid var(--border);
		border-radius: 8px;
		font-size: 0.88rem;
		color: var(--fg-1);
		cursor: context-menu;
	}
</style>
