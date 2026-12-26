<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import FlowChart, { type FlowArrow, type FlowBox } from '$lib/components/FlowChart.svelte';

	const shell = catalogShellPropsForSlug('/flowchart')!;

	let boxes = $state<FlowBox[]>([
		{ id: 'kettle', text: 'Boil the kettle', x: 232, y: 64 },
		{ id: 'milk', text: 'Does the milk go in first?', x: 232, y: 184 },
		{ id: 'argue', text: 'Argue until the water is cold', x: 72, y: 184 },
		{ id: 'pour', text: 'Pour the water, then the milk', x: 232, y: 304 },
		{ id: 'biscuit', text: 'Dunk a biscuit', x: 72, y: 304 },
		{ id: 'fallen', text: 'Did it fall in?', x: 72, y: 424 },
		{ id: 'enjoy', text: 'Lovely cup of tea', x: 232, y: 424 }
	]);
	let arrows = $state<FlowArrow[]>([
		{ from: 'kettle', to: 'milk' },
		{ from: 'milk', to: 'argue', text: 'yes' },
		{ from: 'argue', to: 'kettle' },
		{ from: 'milk', to: 'pour', text: 'no' },
		{ from: 'pour', to: 'biscuit' },
		{ from: 'biscuit', to: 'fallen' },
		{ from: 'fallen', to: 'biscuit', text: 'yes' },
		{ from: 'fallen', to: 'enjoy', text: 'no' }
	]);

	const codeExplanation =
		"A chart is two plain lists: boxes, and the arrows between them. Each arrow only knows which two boxes it joins, and runs from the middle of one to the middle of the other, behind them both. So arrows follow the boxes by themselves. Every change makes new lists and keeps the old ones, which is all Undo needs.";
</script>

<svelte:head>
	<title>FlowChart — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'Drag and drop', 'Keyboard', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="fcd">
			<h3>How to make a cup of tea</h3>
			<FlowChart bind:boxes bind:arrows label="How to make a cup of tea" />
			<p>Drag a box. Drag its blue dot to another box to join them. Double-click to type. Then settle the milk question your own way.</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>boxes</code></td>
					<td><code>FlowBox[]</code></td>
					<td>required</td>
					<td>The boxes: <code>{'{ id, text, x, y }'}</code>. Use <code>bind:</code> to get the changes back.</td>
				</tr>
				<tr>
					<td><code>arrows</code></td>
					<td><code>FlowArrow[]</code></td>
					<td>required</td>
					<td>The arrows: <code>{'{ from, to, text? }'}</code>. Use <code>bind:</code> to get the changes back.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Flow chart'</code></td>
					<td>What the chart is about, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.fcd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}

	h3,
	p {
		margin: 0;
	}
</style>
