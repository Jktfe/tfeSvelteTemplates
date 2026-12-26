<script lang="ts">
	import BubblePacking, { type BubbleItem } from '$lib/components/BubblePacking.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/bubblepacking')!;
	const finds = [
		{ id: 'paper', label: 'Receipts', value: 41, color: '#f5b74e', note: 'None for the jumper I need to return.' },
		{ id: 'ties', label: 'Hair ties', value: 17, color: '#8350aa', note: 'So that’s where they all went.' },
		{ id: 'money', label: 'Coins', value: 9, color: '#259389', note: 'Three currencies. No trolley pound.' },
		{ id: 'pens', label: 'Pens', value: 6, color: '#ec7665', note: 'All six are dead.' },
		{ id: 'clips', label: 'Clips', value: 5, color: '#94b6ed', note: 'One for every working day.' },
		{ id: 'keys', label: 'Keys', value: 3, color: '#d990af', note: 'The locks are a mystery.' },
		{ id: 'mint', label: 'Mint', value: 1, color: '#8bddad', note: 'Age unknown. Best left wrapped.' }
	];
	let available = $state(520);
	let selected = $state<BubbleItem>();
	const find = $derived(finds.find(item => item.id === selected?.id));
</script>

<ComponentPageShell
	{...shell.props}
	codeExplanation="Each circle’s area represents a count. Starting with the largest, the chart tries 32 directions and places the next circle just beyond its neighbours."
	tags={['Svelte 5', 'SVG', 'Zero deps']}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>What’s in the bottom of the bag?</h3>
			<p>A made-up haul of 82 things. Pick a bubble to see what turned up.</p>
			<div class="bag" bind:clientWidth={available}>
				<BubblePacking data={finds} width={available} height={380} onBubbleClick={item => selected = item} />
			</div>
			<p class="find" aria-live="polite">
				{#if find}
					<strong>{find.label} · {find.value}</strong> {find.note}
				{:else}
					Can you spot the mint?
				{/if}
			</p>
			<details>
				<summary>Everything in the bag</summary>
				{#each finds as item (item.id)}
					<p><strong>{item.label} · {item.value}</strong> {item.note}</p>
				{/each}
			</details>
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
					<td><code>data</code></td>
					<td><code>BubbleItem[]</code></td>
					<td>required</td>
					<td>Bubbles with id, label, value and optional group/color.</td>
				</tr>
				<tr>
					<td><code>width</code> / <code>height</code></td>
					<td><code>number</code></td>
					<td><code>600</code></td>
					<td>SVG dimensions in pixels.</td>
				</tr>
				<tr>
					<td><code>colorScheme</code></td>
					<td><code>string[]</code></td>
					<td>Tableau10</td>
					<td>Hex palette mapped per group.</td>
				</tr>
				<tr>
					<td><code>showLabels</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Show names on bubbles with a radius of at least 20 units.</td>
				</tr>
				<tr>
					<td><code>onBubbleClick</code> / <code>onBubbleHover</code></td>
					<td><code>(b) =&gt; void</code></td>
					<td>—</td>
					<td>Interaction callbacks.</td>
				</tr>
				<tr>
					<td><code>tooltipFormatter</code></td>
					<td><code>(b) =&gt; string</code></td>
					<td>—</td>
					<td>Custom function returning the tooltip body text.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.bag { width: min(100%, 520px); margin: auto; }
	.chart-story .find { min-height: 3lh; text-wrap: balance; }
	.find strong { display: block; color: var(--fg-1); }
	summary { padding: 0.75rem; cursor: pointer; }
</style>
