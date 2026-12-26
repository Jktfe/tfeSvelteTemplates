<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import DonutChart from '$lib/components/DonutChart.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/donutchart')!;
	const codeExplanation = 'Each slice is one circle, measured as 100 long, so its length is its share. The list underneath is real text, and works without JavaScript.';
	const slices = [
		{ label: 'Under the sofa', value: 8, colour: '#7854d6' },
		{ label: 'Inside a duvet', value: 6, colour: '#149884' },
		{ label: 'Dog bed', value: 4, colour: '#e87b32' },
		{ label: 'Still missing', value: 2, colour: '#d4456e' }
	];
	let pie = $state(false);

	const biscuits = [
		{ label: 'The night porter', value: 41, colour: '#7854d6' },
		{ label: 'The Grey Lady, who says she can’t eat', value: 17, colour: '#149884' },
		{ label: 'Room 4', value: 12, colour: '#e87b32' },
		{ label: 'The dragon (one, politely)', value: 0.1, colour: '#d4456e' }
	];
</script>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'SVG', 'Zero-dep']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>Where do odd socks go?</h3>
			<p>Twenty socks went missing in this made-up laundry census. The dog has declined to comment.</p>
			<div class="choices" role="group" aria-label="Chart shape">
				<button type="button" aria-pressed={!pie} onclick={() => pie = false}>Ring</button>
				<button type="button" aria-pressed={pie} onclick={() => pie = true}>Pie</button>
			</div>
			<DonutChart data={slices} {pie} centre="socks" ariaLabel="Where odd socks go" />
			<h3 class="next-story">Who owes the biscuit tin?</h3>
			<p>Long names wrap, and a very small share still gets a sliver.</p>
			<DonutChart data={biscuits} format={(n) => '£' + n.toFixed(2)} centre="owed" ariaLabel="Biscuit debts" />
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
					<td><code>DonutSlice[]</code></td>
					<td><code>required</code></td>
					<td>Each <code>{'{ label, value, colour }'}</code>.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Donut chart'</code></td>
					<td>What the chart shows. Screen readers say it.</td>
				</tr>
				<tr>
					<td><code>pie</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>A solid circle instead of a ring.</td>
				</tr>
				<tr>
					<td><code>centre</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>A word under the total in the middle of the ring.</td>
				</tr>
				<tr>
					<td><code>format</code></td>
					<td><code>(n: number) =&gt; string</code></td>
					<td><code>1,250,000</code></td>
					<td>Changes how numbers are written.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.next-story { margin-top: 2.5rem !important; }
</style>
