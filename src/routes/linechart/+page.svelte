<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import LineChart from '$lib/components/LineChart.svelte';
	import '../chart-demo.css';

	const shell = catalogShellPropsForSlug('/linechart')!;
	const codeExplanation = 'Each hour gets the same space. Compare the two lines with the arrow keys, or tap to keep a reading and tap again to release it.';
	const hours = ['8', '9', '10', '11', '12', '1', '2'];
	const series = [
		{ name: 'Biscuits left', colour: '#df702a', points: [24, 22, 19, 9, 6, 3, 0].map((y, x) => ({ x, y })) },
		{ name: 'Cups of tea', colour: '#248eb6', points: [0, 2, 3, 8, 10, 11, 12].map((y, x) => ({ x, y })) }
	];
</script>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'Theme-aware', 'SVG', 'Zero-deps']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="chart-story">
			<h3>Who opened the tin at eleven?</h3>
			<p>Ten biscuits vanished in an hour. Tap an hour to compare tea and biscuits from 8 am to 2 pm in this made-up kitchen mystery.</p>
			<LineChart {series} formatX={(x) => hours[x]} />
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
					<td><code>series</code></td>
					<td><code>LineSeries[]</code></td>
					<td><code>[]</code></td>
					<td>Array of <code>{'{ name, colour, points: { x, y }[] }'}</code>.</td>
				</tr>
				<tr>
					<td><code>height</code></td>
					<td><code>number</code></td>
					<td><code>320</code></td>
					<td>Plot height in px; width is responsive to the container.</td>
				</tr>
				<tr>
					<td><code>xLabel</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Title beneath the X axis (also the table's X header).</td>
				</tr>
				<tr>
					<td><code>yLabel</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Title rotated beside the Y axis.</td>
				</tr>
				<tr>
					<td><code>yTicks</code></td>
					<td><code>number</code></td>
					<td><code>5</code></td>
					<td>Target number of Y gridlines (nice-scaled).</td>
				</tr>
				<tr>
					<td><code>showDots</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Draw a marker at each data point.</td>
				</tr>
				<tr>
					<td><code>showLegend</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Show the colour-swatch legend below the chart.</td>
				</tr>
				<tr>
					<td><code>formatX</code></td>
					<td><code>(x: number) =&gt; string</code></td>
					<td><code>String</code></td>
					<td>Formats X tick + tooltip labels.</td>
				</tr>
				<tr>
					<td><code>formatY</code></td>
					<td><code>(y: number) =&gt; string</code></td>
					<td>compact (<code>12k</code>)</td>
					<td>Formats Y tick + tooltip values.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td>auto-generated</td>
					<td>Accessible name for the chart image + table caption.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Extra CSS class on the wrapper.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>
