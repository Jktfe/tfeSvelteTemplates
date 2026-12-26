<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ScrollProgressBar from '$lib/components/ScrollProgressBar.svelte';

	const shell = catalogShellPropsForSlug('/scrollprogressbar')!;

	const fills = {
		Sunset: 'linear-gradient(90deg, #6366f1, #ec4899, #f59e0b)',
		Lagoon: 'linear-gradient(90deg, #0ea5e9, #10b981)',
		Violet: '#7c3aed',
		Red: '#e11d48'
	};

	let color = $state(fills.Sunset);
	let position = $state<'top' | 'bottom'>('top');
	let thickness = $state(5);

	const codeExplanation =
		"The bar is always full width, and CSS hides the part you haven't reached. Normally an animation runs on a clock. Here, animation-timeline runs it on the scrollbar instead: halfway down the page is halfway through the animation. No JavaScript runs as you scroll, except in older browsers, which use a small scroll listener.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ScrollProgressBar {color} {position} height="{thickness}px" />

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS only', 'Scroll-driven', 'Reading']} {codeExplanation}>
	{#snippet demo()}
		<div class="spb-demo">
			<section class="spb-section">
				<h3>This page has one</h3>
				<p>Scroll, and watch the {position} edge of the window. Change it here:</p>
				<div class="spb-controls">
					<fieldset>
						<legend>Colour</legend>
						{#each Object.entries(fills) as [name, fill] (name)}
							<label>
								<input type="radio" name="colour" value={fill} bind:group={color} />
								<span class="spb-swatch" style:background={fill}></span>{name}
							</label>
						{/each}
					</fieldset>
					<fieldset>
						<legend>Edge</legend>
						<label><input type="radio" name="edge" value="top" bind:group={position} />Top</label>
						<label><input type="radio" name="edge" value="bottom" bind:group={position} />Bottom</label>
					</fieldset>
					<label class="spb-range">
						Thickness: {thickness}px
						<input type="range" min="2" max="16" bind:value={thickness} />
					</label>
				</div>
			</section>

			<section class="spb-section">
				<h3>In a box</h3>
				<p>With <code>follow="box"</code>, the bar follows the box it's in, not the page.</p>
				<!-- tabindex lets people scroll the box with the keyboard. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="spb-box" tabindex="0" role="region" aria-label="A short story to scroll">
					<ScrollProgressBar follow="box" color={fills.Lagoon} height="6px" />
					<div class="spb-story">
						<h4>The lighthouse keeper's cat</h4>
						<p>Every evening, just before the lamp was lit, the cat climbed all ninety-one steps.</p>
						<p>Nobody had taught her to. She sat by the great glass lens and looked out, as if she were counting the boats.</p>
						<p>One night the fog came in so thick that the beam lit nothing but itself. The keeper sighed and reached for his book. The cat did not move.</p>
						<p>Then she stood up, and began to call. Far below, very faintly, somebody called back.</p>
						<p>They brought the little boat in by the sound of her. After that, the keeper always carried her up the last ten steps.</p>
					</div>
				</div>
			</section>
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
					<td><code>follow</code></td>
					<td><code>'page' | 'box'</code></td>
					<td><code>'page'</code></td>
					<td>Follow the whole page, or the scrolling box you put the bar in.</td>
				</tr>
				<tr>
					<td><code>position</code></td>
					<td><code>'top' | 'bottom'</code></td>
					<td><code>'top'</code></td>
					<td>Which edge the bar sits on. In a box, put the bar first for <code>top</code> and last for <code>bottom</code>.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#6366f1'</code></td>
					<td>Any CSS colour or gradient. A gradient is uncovered as you scroll.</td>
				</tr>
				<tr>
					<td><code>height</code></td>
					<td><code>string</code></td>
					<td><code>'4px'</code></td>
					<td>Thickness, as any CSS length.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.spb-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px;
	}
	.spb-section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
	}
	.spb-section h3,
	.spb-section p {
		margin: 0;
		color: var(--fg-1);
	}
	.spb-section h3 {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
	.spb-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 20px 32px;
		padding: 18px 20px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		color: var(--fg-1);
	}
	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 6px;
		color: var(--fg-2);
	}
	label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.spb-range {
		display: grid;
	}
	.spb-swatch {
		width: 2rem;
		height: 0.75rem;
		border-radius: 99px;
	}
	.spb-box {
		height: 16rem;
		overflow-y: auto;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	.spb-story {
		display: grid;
		gap: 1.25rem;
		padding: 2rem;
		font-size: 1.125rem;
		line-height: 1.7;
		color: var(--fg-1);
	}
	.spb-story h4 {
		margin: 0;
		font-size: 1.5rem;
	}
</style>
