<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Tilt3D from '$lib/components/Tilt3D.svelte';

	const shell = catalogShellPropsForSlug('/tilt3d')!;

	let maxTilt = $state(16);
	let glare = $state(true);

	const cards = [
		{ name: 'The Kettle', photo: 'kettle', alt: 'A dented steel kettle', scores: { Speed: 3, Noise: 9 }, fact: 'Boils the moment you leave the room.' },
		{ name: 'The Teapot', photo: 'teapot', alt: 'A small brown iron teapot', scores: { Charm: 9, Drips: 8 }, fact: 'Holds four cups. One of them goes on the table.' },
		{ name: 'The Good Mug', photo: 'mug', alt: 'A plain white mug in the dark', scores: { Size: 7, Fame: 10 }, fact: 'Nobody else may use it. Nobody else has been told.' }
	];

	const codeExplanation =
		"When you point at the card, the script works out how far across and down you are, and passes that to CSS as two angles. CSS turns the card, and a short transition smooths out each move, so there's no animation loop. The outside of the component never turns, which gives the script something still to measure. Touch is ignored, because people touching a card are usually scrolling past it.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Pointer']} {codeExplanation}>
	{#snippet demo()}
		<div class="t3-demo">
			<h3>Collect all three</h3>
			<ul>
				{#each cards as { name, photo, alt, scores, fact } (name)}
					<li>
						<Tilt3D {maxTilt} {glare}>
							<article>
								<img src={asset(`/img/photos/${photo}.webp`)} {alt} />
								<h4>{name}</h4>
								<p>{fact}</p>
								<dl>
									{#each Object.entries(scores) as [score, points] (score)}
										<div><dt>{score}</dt><dd>{points}</dd></div>
									{/each}
								</dl>
							</article>
						</Tilt3D>
					</li>
				{/each}
			</ul>

			<div class="t3-controls">
				<label>How far they turn: {maxTilt}° <input type="range" min="0" max="30" bind:value={maxTilt} /></label>
				<label class="t3-check"><input type="checkbox" bind:checked={glare} /> Light follows the pointer</label>
			</div>
			<p class="t3-note">You need a mouse, a trackpad or a pen. On a touch screen, the cards stay still, so they don't move about as you scroll past.</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td><code>—</code></td>
					<td>The card to turn. It works best as one element.</td>
				</tr>
				<tr>
					<td><code>maxTilt</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>How far the card turns when you point at its edge, in degrees.</td>
				</tr>
				<tr>
					<td><code>glare</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Whether light follows the pointer.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.t3-demo {
		display: grid;
		gap: 1.5rem;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	ul {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* All three in a row, or one under another. Never two and a spare. */
	@media (min-width: 40rem) {
		ul {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	li {
		display: grid;
	}

	/* The cards bring their own dark colours, so they look the same in both themes. */
	article {
		display: grid;
		grid-template-rows: auto auto 1fr auto;
		gap: 0.625rem;
		padding: 0.875rem;
		border: 1px solid #a87b2d;
		border-radius: 0.875rem;
		background: linear-gradient(160deg, #26304a, #10151f 60%);
		color: #f4f1ea;
		box-shadow: 0 0.75rem 1.5rem rgb(0 0 0 / 0.3);
	}

	img {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		border: 1px solid #d9b45b;
		border-radius: 0.375rem;
		object-fit: cover;
	}

	h4 {
		margin: 0;
		color: inherit;
		font: 400 1.5rem / 1.2 Georgia, serif;
		text-transform: none;
	}

	article p {
		margin: 0;
		color: inherit;
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		margin: 0;
	}

	dl div {
		display: flex;
		justify-content: space-between;
		padding-block: 0.375rem;
		border-top: 1px solid #a87b2d;
		font-size: 0.875rem;
	}

	dd {
		margin: 0;
		color: #d9b45b;
		font-weight: 700;
	}

	.t3-controls {
		accent-color: #a87b2d;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		color: var(--fg-1);
	}

	.t3-controls label {
		display: grid;
		gap: 0.375rem;
	}

	.t3-controls .t3-check {
		display: flex;
		align-items: center;
	}

	.t3-note {
		margin: 0;
		color: var(--fg-2);
	}
</style>
