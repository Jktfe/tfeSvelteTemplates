<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Sparkline from '$lib/components/Sparkline.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/sparkline')!;
	const codeExplanation = 'Each line scales to its own range. Compare the shape of the week across rows and read the final count beside each line.';
	const trails = [
		{ label: 'Chips stolen', values: [2, 3, 2, 4, 3, 8, 12] },
		{ label: 'Hats inspected', values: [3, 6, 3, 8, 2, 5, 3] },
		{ label: 'Ice creams lost', values: [7, 5, 4, 6, 3, 1, 0] }
	];
	let fill = $state(true);
</script>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'SVG', 'Zero-dep']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>A week on the pier</h3>
			<p>A made-up seagull diary, Monday to Sunday. Each line has its own scale. The last number is Sunday’s count.</p>
			<div class="choices">
				<button type="button" aria-pressed={fill} onclick={() => fill = !fill}>Shade under the lines</button>
			</div>
			{#each trails as trail (trail.label)}
				<section class="spark-section">
					<h4>{trail.label}</h4>
					<div><Sparkline data={trail.values} label={trail.label} {fill} last /></div>
					<strong>{trail.values.at(-1)}</strong>
				</section>
			{/each}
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
					<td><code>number[]</code></td>
					<td><code>[]</code></td>
					<td>The series to plot, left to right; non-finite entries are dropped.</td>
				</tr>
				<tr>
					<td><code>width</code></td>
					<td><code>number</code></td>
					<td><code>120</code></td>
					<td>SVG viewBox width in user units.</td>
				</tr>
				<tr>
					<td><code>height</code></td>
					<td><code>number</code></td>
					<td><code>32</code></td>
					<td>SVG viewBox height in user units.</td>
				</tr>
				<tr>
					<td><code>stroke</code></td>
					<td><code>string</code></td>
					<td><code>'currentColor'</code></td>
					<td>Line and dot colour; accepts any CSS colour.</td>
				</tr>
				<tr>
					<td><code>fill</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Draw a soft translucent area beneath the line.</td>
				</tr>
				<tr>
					<td><code>last</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Render a dot on the final data point.</td>
				</tr>
				<tr>
					<td><code>min</code></td>
					<td><code>number | undefined</code></td>
					<td><code>undefined</code></td>
					<td>Override the scale minimum to pin the baseline across charts.</td>
				</tr>
				<tr>
					<td><code>max</code></td>
					<td><code>number | undefined</code></td>
					<td><code>undefined</code></td>
					<td>Override the scale maximum to pin the ceiling across charts.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Prefix for the computed <code>aria-label</code> (e.g. the metric name).</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.spark-section {
		display: grid;
		grid-template-columns: 1fr 1.6fr 2rem;
		gap: 0.75rem;
		align-items: center;
		text-align: left;
		padding-block: 1rem;
		border-top: 1px solid var(--border);
	}
	h4 { margin: 0; }
	.spark-section div { min-width: 0; }
	strong { text-align: right; font-size: 1.3rem; }
</style>
