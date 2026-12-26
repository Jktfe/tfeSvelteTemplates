<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import TreeView, { type TreeNode } from '$lib/components/TreeView.svelte';

	const shell = catalogShellPropsForSlug('/treeview')!;
	const essentials = ['Passports', 'Tickets', 'Sun cream', 'Toothbrushes', 'Phone charger', 'The front door key'];
	const dad = [
		'Travel kettle', 'Emergency teabags', 'Favourite mug', 'Folding chair', 'Spare folding chair',
		'Binoculars', 'Bird book', 'Torch', 'Spare batteries', 'Tape measure', 'Ball of string',
		'Waterproof trousers', 'Road atlas', 'Windbreak', 'Cricket bat', 'Bucket', 'Spade', 'Metal detector'
	];
	const items = (names: string[]) => names.map(label => ({ id: label, label }));
	const bags: TreeNode[] = [
		{ id: 'need', label: "Things we’ll need", children: items(essentials) },
		{ id: 'dad', label: 'Things Dad insists on', children: [
			...items(dad),
			{ id: 'case', label: 'Toolbox', children: [
				{ id: 'tin', label: 'Biscuit tin', children: [
					{ id: 'pocket', label: 'Tiny envelope', children: items(['Spare key to the toolbox']) }
				] }
			] }
		] }
	];
	let expanded = $state.raw(new Set(['need']));
	let selected = $state.raw(new Set([...essentials.slice(0, 4), ...dad, 'Spare key to the toolbox']));
	const needed = $derived(essentials.filter(id => selected.has(id)).length);
	const codeExplanation = 'The list stores only the items you pack. A branch gets a tick when everything inside is packed and a dash when only some things are packed. Closing a branch keeps all your choices.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Keyboard', 'Checkboxes']} {codeExplanation}>
	{#snippet demo()}
		<section class="packing">
			<h3>Will it all fit in the boot?</h3>
			<p>Tick a row to pack everything inside. Tap the arrow beside Dad’s list to see what he needs for two nights away.</p>
			<div class="bag">
				<div class="counts" role="status">
					<span>Essentials <strong>{needed} of 6</strong></span>
					<span>Dad’s extras <strong>{selected.size - needed} of 19</strong></span>
				</div>
				<TreeView nodes={bags} checkboxes bind:expanded bind:selected label="Holiday packing list" />
			</div>
			<p>Use the arrow keys to explore, type a letter to jump to a name, or press Space to pack it.</p>
		</section>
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
					<td><code>nodes</code></td>
					<td><code>TreeNode[]</code></td>
					<td><code>[]</code></td>
					<td>Hierarchical data. Each node is <code>{'{ id, label, children? }'}</code>.</td>
				</tr>
				<tr>
					<td><code>checkboxes</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Show tri-state checkboxes that cascade down and bubble up.</td>
				</tr>
				<tr>
					<td><code>expanded</code></td>
					<td><code>Set&lt;string&gt;</code> (bindable)</td>
					<td><code>new Set()</code></td>
					<td>IDs of currently open branches.</td>
				</tr>
				<tr>
					<td><code>selected</code></td>
					<td><code>Set&lt;string&gt;</code> (bindable)</td>
					<td><code>new Set()</code></td>
					<td>IDs of checked <strong>leaf</strong> nodes; parent state is derived.</td>
				</tr>
				<tr>
					<td><code>defaultExpandAll</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Expand every branch on first render.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Tree'</code></td>
					<td>Accessible name (<code>aria-label</code>) for the tree.</td>
				</tr>
				<tr>
					<td><code>onselect</code></td>
					<td><code>(id, state) =&gt; void</code></td>
					<td>—</td>
					<td>Reports a tick change or a plain leaf choice. Use expanded for open branches.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.packing { width: min(100%, 34rem); margin: auto; color: var(--fg-1); }
	h3 { margin: 0; font-size: clamp(1.35rem, 4vw, 2rem); line-height: 1.2; }
	p { color: var(--fg-2); margin: 0.8rem 0; text-wrap: pretty; }
	.bag { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
	.counts {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding: 0.75rem;
		background: light-dark(#e2f3ef, #173b39);
		color: light-dark(#12443c, #b0f7e1);
	}
	strong { display: block; font-size: 1.25rem; }
</style>
