<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Sunburst from '$lib/components/Sunburst.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/sunburst')!;
	const codeExplanation = 'Each ring adds detail. The inner ring groups the finds by room. The outer ring divides each room into hiding places. Select a room to zoom in.';
	let { data }: { data: import('./$types').PageData } = $props();
	let size = $state(440);
</script>

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'SVG', 'Zero deps', 'Hierarchy', 'A11y']}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>Where did the dog hide the biscuits?</h3>
			<p>A made-up hunt for 30 biscuits. Pick a room on the inner ring to explore the hiding places.</p>
			<div class="hunt" bind:clientWidth={size}>
				<Sunburst data={data.hunt} width={size} height={size} />
			</div>
			<details>
				<summary>See every hiding place</summary>
				{#each data.hunt.children as room (room.name)}
					<p><strong>{room.name}</strong> · {room.children.map(place => place.name + ' (' + place.value + ')').join(' · ')}</p>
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
					<td><code>SunburstNode</code></td>
					<td>required</td>
					<td>Root of the hierarchy. Leaves need a numeric <code>value</code>.</td>
				</tr>
				<tr>
					<td><code>width</code> / <code>height</code></td>
					<td><code>number</code></td>
					<td><code>500</code></td>
					<td>Pixel dimensions of the SVG.</td>
				</tr>
				<tr>
					<td><code>colorScheme</code></td>
					<td><code>string[]</code></td>
					<td>categorical</td>
					<td>Colours cycle through siblings unless a node specifies its own colour.</td>
				</tr>
				<tr>
					<td><code>showLabels</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Show names on slices wider than ten degrees.</td>
				</tr>
				<tr>
					<td><code>onNodeClick</code></td>
					<td><code>(node) =&gt; void</code></td>
					<td>—</td>
					<td>Fires on segment click before the zoom animation.</td>
				</tr>
				<tr>
					<td><code>tooltipFormatter</code></td>
					<td><code>(node) =&gt; string</code></td>
					<td>—</td>
					<td>Custom tooltip body. Receives the hovered node.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.hunt {
		width: min(100%, 440px);
		margin: auto;
	}
	.hunt :global(.arc) { opacity: 1; }
	.hunt :global(.label) { font-size: clamp(13px, 2vw, 16px); }
	summary { cursor: pointer; padding: 0.75rem; }
</style>
