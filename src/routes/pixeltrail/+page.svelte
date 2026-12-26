<script lang="ts">
	import { asset } from '$app/paths';
	import ClickSpark from '$lib/components/ClickSpark.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import PixelTrail from '$lib/components/PixelTrail.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/pixeltrail')!;

	const wishes = ['a quiet Monday', 'a longer lunch', 'the other sock', 'a dog that can cook'];
	let wish = $state(-1);

	let comet = $state(true);
	let size = $state(30);
	let length = $state(80);

	const codeExplanation =
		'When the mouse moves, PixelTrail adds a few marks along the way it came. CSS shrinks and fades each one, and when that ends the mark is taken out of the page. There is a limit on how many there can be at once, so waving wildly is fine.';
</script>

<svelte:head>
	<title>PixelTrail — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Pointer', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section>
				<h3>Be the comet</h3>
				<p>Move across the sky, and click to scatter some stardust.</p>
				<PixelTrail comet>
					<ClickSpark shape="star" color="#f3dfa2" count={14} distance={110}>
						<div class="sky">
							<h4>Tonight: one comet, possibly you</h4>
							<p>The astronomer has gone to put the kettle on.</p>
							<button type="button" onclick={() => (wish = (wish + 1) % wishes.length)}>Make a wish</button>
							<p role="status">{wish < 0 ? '' : `You wished for ${wishes[wish]}.`}</p>
							<svg viewBox="0 0 480 64" aria-hidden="true">
								<path d="M0 60C70 40 140 56 214 56h52c70 0 140-20 214 2M218 56V38h44v18M212 38a28 28 0 0 1 56 0zM232 18l24-15 5 8-22 14" />
								<path class="lit" d="M236 56V45h8v11" />
							</svg>
						</div>
					</ClickSpark>
				</PixelTrail>
			</section>

			<section>
				<h3>Who’s been cutting bread in here?</h3>
				<p>The same thing with square pixels, in three shades of crumb.</p>
				<PixelTrail colors={['#f0d9a8', '#d9b45b', '#b98a45']} size={7}>
					<div class="bread">
						<img src={asset('/img/photos/food-bread.webp')} alt="A brown loaf with a seeded crust, and two slices cut from it" draggable="false" />
						<p>It wasn’t me.</p>
					</div>
				</PixelTrail>
			</section>

			<section>
				<h3>Make your own</h3>
				<div class="controls">
					<label><input type="checkbox" bind:checked={comet} onchange={() => (size = comet ? 30 : 10)} /> Comet</label>
					<label>Size <input type="range" min="4" max="60" bind:value={size} /> {size}px</label>
					<label>Length <input type="range" min="8" max="150" bind:value={length} /> {length}</label>
				</div>
				<PixelTrail {comet} {size} {length}>
					<div class="yours">Wave here</div>
				</PixelTrail>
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
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>What people move across.</td>
				</tr>
				<tr>
					<td><code>comet</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>A soft, glowing tail instead of square pixels.</td>
				</tr>
				<tr>
					<td><code>colors</code></td>
					<td><code>string[]</code></td>
					<td>three golds</td>
					<td>Any CSS colours. The trail goes through them in turn.</td>
				</tr>
				<tr>
					<td><code>size</code></td>
					<td><code>number</code></td>
					<td><code>10</code>, or <code>30</code> for a comet</td>
					<td>How big each mark is, in pixels.</td>
				</tr>
				<tr>
					<td><code>length</code></td>
					<td><code>number</code></td>
					<td><code>80</code></td>
					<td>The most marks there can be at once. More makes a longer tail.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		gap: 2.5rem;
	}
	h3 {
		margin: 0 0 0.25rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	section > p {
		margin: 0 0 0.75rem;
	}

	.sky {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.75rem;
		min-height: 22rem;
		padding: 3rem 1rem 0;
		overflow: hidden;
		border-radius: 1rem;
		/* A few stars, over a night sky. */
		background:
			radial-gradient(1.5px 1.5px at 12% 22%, #fff, transparent),
			radial-gradient(1px 1px at 24% 71%, #fff, transparent),
			radial-gradient(2px 2px at 38% 12%, #f3dfa2, transparent),
			radial-gradient(1px 1px at 57% 84%, #fff, transparent),
			radial-gradient(1.5px 1.5px at 71% 18%, #ffe9c9, transparent),
			radial-gradient(1px 1px at 83% 62%, #fff, transparent),
			radial-gradient(2px 2px at 92% 33%, #fff, transparent),
			linear-gradient(#10151f, #1f2840);
		color: #f4f1ea;
		text-align: center;
	}
	.sky h4 {
		margin: 0;
		color: inherit;
		font: 400 clamp(1.5rem, 5vw, 2.4rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	.sky p {
		min-height: 1.5em;
		margin: 0;
		color: #cfc6b2;
	}
	.sky button {
		padding: 0.6rem 1.2rem;
		border: 1px solid #d9b45b;
		border-radius: 0.25rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.sky button:focus-visible {
		outline: 3px solid #f3dfa2;
		outline-offset: 3px;
	}
	/* The observatory. Somebody's in, by the light under the dome. */
	.sky svg {
		width: calc(100% + 2rem);
		margin-top: auto;
		fill: none;
		stroke: #f4f1ea;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.sky .lit {
		fill: #d9b45b;
		stroke: #d9b45b;
	}

	.bread {
		position: relative;
		height: 18rem;
		overflow: hidden;
		border-radius: 1rem;
	}
	.bread img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.bread p {
		position: absolute;
		inset: auto auto 1rem 1rem;
		margin: 0;
		padding: 0.5rem 0.9rem;
		background: #fbf7ee;
		color: #10151f;
		font: 1.25rem / 1.2 Georgia, serif;
	}
	.yours {
		display: grid;
		place-content: center;
		min-height: 12rem;
		border: 1px dashed currentColor;
		border-radius: 1rem;
		text-align: center;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		margin-bottom: 0.75rem;
	}
	.controls label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
</style>
