<script lang="ts">
	import HoloCard from '$lib/components/HoloCard.svelte';
	import Tilt3D from '$lib/components/Tilt3D.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/holocard')!;

	const prints = [
		{ file: 'teapot', name: 'Teapot', price: '£24' },
		{ file: 'lamp', name: 'Lamp', price: '£18' },
		{ file: 'tortoise', name: 'Tortoise', price: '£30' }
	];

	const codeExplanation =
		'HoloCard wraps any element with a cursor-driven holographic foil. A conic-gradient ring rotates with the cursor angle from the centre of the host while a diagonal sheen tracks the pointer position. Three intensities and four palettes preset the foil and sheen strengths together. HoloCard does not rotate — wrap it inside Tilt3D for a rare trading card that tips as you point at it. Reduced motion locks the foil to a low-opacity static appearance.';
</script>

<svelte:head>
	<title>HoloCard — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Cursor-driven holographic-foil shimmer wrapper. Three intensities, four palettes, composes with Tilt3D, reduced-motion safe."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Pointer', 'CSS-only', 'Reduced-motion safe']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="hc-stack">
			<!-- Stages alternate between dark (rare card / cosmic feel) and light (product thumbs).
			     Both are deliberate demo content — foil reads differently on each. -->
			<div class="hc-stage hc-stage--trading">
				<HoloCard intensity="iridescent" palette="rainbow">
					<article class="hc-card">
						<div class="hc-photo" style="background-image: url(/img/cardstack/northern-lights.webp)"></div>
						<h3>Green Sky</h3>
						<div class="hc-meta">
							<span>No. 1 of 1</span>
							<span>Rare</span>
						</div>
						<p>Seen by one person, who was taking the bins out.</p>
					</article>
				</HoloCard>
			</div>

			<div class="hc-stage hc-stage--badge">
				<HoloCard intensity="cosmic" palette="cosmic">
					<span class="hc-badge">Member</span>
				</HoloCard>
				<HoloCard intensity="cosmic" palette="gold">
					<span class="hc-badge hc-badge--gold">Very important</span>
				</HoloCard>
				<HoloCard intensity="iridescent" palette="rainbow">
					<span class="hc-badge">Knows the Wi-Fi password</span>
				</HoloCard>
			</div>

			<div class="hc-stage hc-stage--products">
				{#each prints as print (print.name)}
					<HoloCard intensity="subtle" palette="pastel">
						<figure class="hc-product">
							<div class="hc-product__img" style="background: url(/img/photos/{print.file}.webp) center / cover"></div>
							<figcaption>
								<strong>{print.name}</strong>
								<span>{print.price}</span>
							</figcaption>
						</figure>
					</HoloCard>
				{/each}
			</div>

			<div class="hc-stage hc-stage--compose">
				<Tilt3D maxTilt={18} glare={false}>
					<HoloCard intensity="iridescent" palette="rainbow">
						<article class="hc-card hc-card--compose">
							<div class="hc-photo" style="background-image: url(/img/cardstack/desert-dunes.webp)"></div>
							<h3>The Long Way Round</h3>
							<div class="hc-meta">
								<span>240 miles</span>
								<span>Legendary</span>
							</div>
							<p>Dad would not ask for directions.</p>
						</article>
					</HoloCard>
				</Tilt3D>
			</div>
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
					<td><code>intensity</code></td>
					<td><code>'subtle' | 'iridescent' | 'cosmic'</code></td>
					<td><code>'iridescent'</code></td>
					<td>Bundles foil opacity with sheen strength.</td>
				</tr>
				<tr>
					<td><code>palette</code></td>
					<td><code>'rainbow' | 'pastel' | 'cosmic' | 'gold'</code></td>
					<td><code>'rainbow'</code></td>
					<td>Conic-gradient palette preset.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>The element the foil should drape over.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.hc-stack {
		display: grid;
		gap: 1.25rem;
	}
	.hc-stage {
		padding: 2rem;
		border-radius: var(--r-2);
		display: flex;
		gap: 1.25rem;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
	}
	/* The stages are dark on purpose: foil reads best against it. One ink, one paper, one gold. */
	.hc-stage--trading,
	.hc-stage--badge,
	.hc-stage--compose {
		background: #0d1016;
	}
	.hc-stage--badge {
		gap: 1rem;
	}
	.hc-stage--compose {
		min-height: 360px;
	}
	.hc-stage--trading :global(.holo.holo),
	.hc-stage--compose :global(.holo.holo) {
		--holo-foil-blend: screen;
	}
	/* Gently, so the photograph and the words stay clear. */
	.hc-stage--trading :global(.holo-foil),
	.hc-stage--compose :global(.holo-foil) {
		--holo-saturation: 0.22;
	}
	/* A light stage as well: foil should read soft on bright surfaces. */
	.hc-stage--products {
		background: var(--surface);
		border: 1px solid var(--border);
		gap: 1rem;
	}

	.hc-card {
		display: block;
		width: 260px;
		max-width: 100%;
		padding: 0.75rem 0.75rem 1rem;
		border: 1px solid #a98b47;
		border-radius: 14px;
		background: #171b23;
		color: #ece8df;
	}
	.hc-photo {
		aspect-ratio: 4 / 5;
		border-radius: 6px;
		background-position: center;
		background-size: cover;
	}
	.hc-card h3 {
		margin: 0.75rem 0 0.25rem;
		font-family: Georgia, serif;
		font-size: 1.4rem;
		font-weight: 400;
	}
	.hc-card p {
		margin: 0.5rem 0 0;
		font-size: 0.85rem;
		line-height: 1.4;
	}
	.hc-meta {
		display: flex;
		justify-content: space-between;
		font-size: 0.8rem;
		color: #d9b45b;
	}
	.hc-badge {
		display: inline-block;
		padding: 0.6rem 1.1rem;
		border: 1px solid #a98b47;
		border-radius: 999px;
		background: #171b23;
		color: #ece8df;
		font-size: 0.85rem;
		font-weight: 600;
	}
	.hc-badge--gold {
		background: #d9b45b;
		color: #171b23;
	}
	.hc-product {
		width: 180px;
		margin: 0;
		padding: 0.75rem;
		border-radius: 6px;
		background: var(--surface-2, #fff);
		color: var(--fg-1, #18191c);
		box-shadow: 0 0 0 1px var(--border, #e2e8f0);
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.hc-product__img {
		width: 100%;
		aspect-ratio: 4 / 5;
	}
	.hc-product figcaption {
		display: flex;
		justify-content: space-between;
		font-size: 0.85rem;
	}
</style>
