<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import WaveText from '$lib/components/WaveText.svelte';

	const shell = catalogShellPropsForSlug('/wavetext')!;

	let text = $state('Gone for a paddle');
	let height = $state(0.2);
	let length = $state(12);
	let duration = $state(2000);
	let playing = $state(false);

	const codeExplanation =
		"Every letter has the same small CSS animation: up, down, and a gentle tilt. Each one starts a little later than the letter before. The animation is paused, so the letters freeze part-way through, and together they make the shape of a wave. Pointing at the words un-pauses it, and the wave rolls on from where it was. There's no script doing the moving.";
</script>

<svelte:head>
	<title>WaveText — TFE / Svelte Templates</title>
	<meta name="description" content="Words that sit on a wave. Point at them, and the wave moves." />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Text', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="wtd">
			<section class="wtd-sea">
				<h3><WaveText {text} {height} {length} {duration} {playing} /></h3>
				<svg viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
					{#each [18, 34, 50, 66, 82] as down (down)}
						<path d="M{down * -2} {down}q75-22 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0" />
					{/each}
				</svg>
			</section>

			<div class="wtd-controls">
				<button type="button" onclick={() => (playing = !playing)}>{playing ? 'Calm the sea' : 'Make waves'}</button>
				<label>Words <input type="text" maxlength="60" bind:value={text} /></label>
				<label>Height: {height} <input type="range" min="0" max="0.6" step="0.05" bind:value={height} /></label>
				<label>Letters on each wave: {length} <input type="range" min="4" max="30" bind:value={length} /></label>
				<label>Time for each wave: {duration}ms <input type="range" min="1000" max="6000" step="250" bind:value={duration} /></label>
			</div>

			<section>
				<h3 class="wtd-title">Inside a link</h3>
				<p class="wtd-link"><a href="#top"><WaveText text="Back to the surface" height={0.12} /></a></p>
				<p>Reach it with Tab, and it waves too.</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>text</code></td>
					<td><code>string</code></td>
					<td>required</td>
					<td>The words on the wave.</td>
				</tr>
				<tr>
					<td><code>height</code></td>
					<td><code>number</code></td>
					<td><code>0.2</code></td>
					<td>How far letters move up and down, compared to their size.</td>
				</tr>
				<tr>
					<td><code>length</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>How many letters fit on one wave.</td>
				</tr>
				<tr>
					<td><code>duration</code></td>
					<td><code>number</code></td>
					<td><code>2000</code></td>
					<td>How long each wave takes to pass, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>playing</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Keeps the wave moving, instead of waiting for someone to point at it.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.wtd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2rem;
		color: var(--fg-1);
	}

	.wtd-sea {
		padding-top: 3rem;
		overflow: clip;
		border: 1px solid #d8cfbd;
		border-radius: 0.5rem;
		background: #fbf7ee;
		color: #10151f;
		text-align: center;
	}

	.wtd-sea h3 {
		margin: 0 1rem 1.5rem;
		color: inherit;
		font: 400 clamp(2rem, 9vw, 4rem) / 1.2 Georgia, serif;
	}

	.wtd-sea svg {
		display: block;
		width: 100%;
		height: 5rem;
		margin-bottom: 1rem;
		fill: none;
		stroke: #a87b2d;
	}

	/* The drawing is stretched to fit, but its lines stay thin. */
	.wtd-sea path {
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
	}

	.wtd-controls {
		accent-color: #a87b2d;
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 1rem 1.5rem;
	}

	label {
		display: grid;
		gap: 0.375rem;
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	input[type='text'],
	button {
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 1rem;
	}

	button {
		cursor: pointer;
	}

	.wtd-title,
	p {
		margin: 0 0 0.75rem;
	}

	.wtd-link {
		font: 1.5rem/1.4 Georgia, serif;
	}

	a {
		color: inherit;
		text-decoration-color: #a87b2d;
	}

	button:focus-visible,
	input:focus-visible,
	a:focus-visible {
		outline: 2px solid #a87b2d;
		outline-offset: 3px;
	}
</style>
