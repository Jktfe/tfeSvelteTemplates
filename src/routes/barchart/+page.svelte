<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import BarChart from '$lib/components/BarChart.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/barchart')!;
	const codeExplanation = 'Each bar is a div, and its height is a percentage, so CSS shares out the space and nothing measures the page. Bars stand side by side to compare the cats, or pile up to compare the days.';
	const categories = [
		{ label: 'Mon', values: { Pickle: 3, Toast: 5 } },
		{ label: 'Tue', values: { Pickle: 7, Toast: 2 } },
		{ label: 'Wed', values: { Pickle: 4, Toast: 6 } },
		{ label: 'Thu', values: { Pickle: 2, Toast: 3 } },
		{ label: 'Fri', values: { Pickle: 9, Toast: 7 } }
	];
	const series = [{ name: 'Pickle', colour: '#0d9488' }, { name: 'Toast', colour: '#d9622b' }];
	let stacked = $state(false);

	const biscuits = [
		{ label: 'Mon', values: { Biscuits: 6 } },
		{ label: 'Tue', values: { Biscuits: -4 } },
		{ label: 'Wed', values: { Biscuits: -2 } },
		{ label: 'Thu', values: { Biscuits: 8 } },
		{ label: 'Fri', values: { Biscuits: -9 } }
	];

	const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	const claims = [180000, 240000, 210000, 390000, 1250000, 60000, 420000, 380000, 510000, 640000, 470000, 990000];
	const bills = months.map((label, i) => ({ label, values: { Claimed: claims[i] } }));
</script>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'CSS', 'Zero-dependency']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>In or out, Pickle?</h3>
			<p>A made-up tally of the times two cats asked for the door to be opened and then just sat there.</p>
			<div class="choices" role="group" aria-label="Bar layout">
				<button type="button" aria-pressed={!stacked} onclick={() => stacked = false}>By cat</button>
				<button type="button" aria-pressed={stacked} onclick={() => stacked = true}>Together</button>
			</div>
			<BarChart {categories} {series} {stacked} ariaLabel="Pointless trips to the door" />

			<h3>The biscuit tin</h3>
			<p>Bars above the line are biscuits going in. Nobody will say who was home on Friday.</p>
			<BarChart
				categories={biscuits}
				series={[{ name: 'Biscuits', colour: '#d9622b' }]}
				height={200}
				ariaLabel="Biscuits put in and taken out"
			/>

			<h3>What Toast says the vet has cost</h3>
			<p>In May, Toast sneezed. Point at a month, or tap it, for its full name and number.</p>
			<BarChart
				categories={bills}
				series={[{ name: 'Claimed', colour: '#0d9488' }]}
				height={200}
				format={(n) => '£' + n.toLocaleString('en-GB')}
				ariaLabel="Vet bills, according to Toast"
			/>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>categories</code></td><td><code>BarCategory[]</code></td><td><code>required</code></td><td>The columns. Each has a <code>label</code>, and <code>values</code> with a number for each series, by name.</td></tr>
				<tr><td><code>series</code></td><td><code>BarSeries[]</code></td><td><code>required</code></td><td>What each colour stands for: a <code>name</code> and a <code>colour</code>.</td></tr>
				<tr><td><code>ariaLabel</code></td><td><code>string</code></td><td><code>'Bar chart'</code></td><td>What the chart shows. Screen readers say it.</td></tr>
				<tr><td><code>stacked</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Piles the bars up, to compare totals.</td></tr>
				<tr><td><code>height</code></td><td><code>number</code></td><td><code>260</code></td><td>How tall the space for the bars is, in pixels.</td></tr>
				<tr><td><code>format</code></td><td><code>(n: number) =&gt; string</code></td><td><code>1,250,000</code></td><td>Changes how numbers are written.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.chart-story h3:not(:first-child) {
		margin-top: 3.5rem;
	}
</style>
