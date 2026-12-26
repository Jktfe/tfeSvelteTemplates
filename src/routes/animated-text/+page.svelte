<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import AnimatedText from '$lib/components/AnimatedText.svelte';

	const shell = catalogShellPropsForSlug('/animated-text')!;

	let text = $state('Nobody touched the pie');
	let swapText = $state('It was like that already');

	const codeExplanation =
		'The browser can set words along any curve you draw. Two phrases sit on the same one, and a single CSS number decides which you can see. Pointing at them changes that number from 0 to 1, so one phrase spreads out and fades while the other closes up. The only script remembers a tap, for people without a mouse.';
</script>

<svelte:head>
	<title>AnimatedText — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'Text', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="atd">
			<section class="atd-pie">
				<img src={asset('/img/photos/food-pie.webp')} alt="A plate with one slice of apple pie on it. The rest has gone." />
				<AnimatedText {text} {swapText} />
			</section>
			<div class="atd-controls">
				<label>First <input type="text" maxlength="60" bind:value={text} /></label>
				<label>Second <input type="text" maxlength="60" bind:value={swapText} /></label>
			</div>

			<section class="atd-umbrella">
				<h3>On your own curve</h3>
				<!-- The words sit just above the top of the umbrella, on a curve the same shape. -->
				<AnimatedText text="Lovely weather for ducks" swapText="Nobody has asked the ducks" path="M52 150A148 148 0 0 1 348 150" viewBox="0 0 400 156" />
				<svg viewBox="0 0 400 140" aria-hidden="true"><path d="M66 0q22-20 45 0 22-20 45 0 22-20 44 0 22-20 44 0 22-20 45 0 22-20 45 0M66 0a134 134 0 0 1 268 0M200 -134v244a16 16 0 0 1-32 0M111 0Q124-100 200-134 276-100 289 0M156 0Q164-100 200-134 236-100 244 0M200-134v-9" /></svg>
			</section>

			<section class="atd-plain">
				<h3>In your page's own colours</h3>
				<AnimatedText text="I'm only having one biscuit" swapText="I'm only having one packet" />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The phrase people see first.</td></tr>
				<tr><td><code>swapText</code></td><td><code>string</code></td><td>required</td><td>The one that takes its place.</td></tr>
				<tr><td><code>path</code></td><td><code>string</code></td><td>a gentle wave</td><td>The curve to sit on: the <code>d="…"</code> of an SVG path.</td></tr>
				<tr><td><code>viewBox</code></td><td><code>string</code></td><td><code>'0 0 600 150'</code></td><td>The size of the drawing the curve came from: left, top, width, height.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.atd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}

	.atd-pie,
	.atd-umbrella {
		border-radius: 0.5rem;
		overflow: hidden;
		font-family: Georgia, serif;
	}

	h3 {
		margin: 0;
		color: inherit;
		font: 400 1.25rem/1.3 Georgia, serif;
	}

	.atd-plain h3 {
		margin-bottom: 1rem;
	}

	.atd-plain {
		color: var(--fg-1);
		font-family: Georgia, serif;
	}

	/* The words are on ink, under the evidence. */
	.atd-pie {
		background: #10151f;
		color: #d9b45b;
		font-weight: 700;
	}
	.atd-pie img {
		display: block;
		width: 100%;
		aspect-ratio: 2 / 1;
		object-fit: cover;
	}
	.atd-pie :global(button) {
		padding: 0.5rem 1rem;
	}

	.atd-umbrella {
		padding: 1.5rem 1rem;
		background: #fbf7ee;
		color: #10151f;
	}
	.atd-umbrella svg {
		display: block;
		max-width: 26rem;
		margin: auto;
		overflow: visible;
		fill: none;
		stroke: #a87b2d;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		pointer-events: none; /* The umbrella reaches up into the button, so let a tap through. */
	}
	.atd-umbrella :global(button) {
		max-width: 26rem;
		margin: 1rem auto 0;
	}

	.atd-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}

	label {
		display: grid;
		flex: 1 1 14rem;
		gap: 0.375rem;
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	input {
		min-width: 0;
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 1rem;
	}
</style>
