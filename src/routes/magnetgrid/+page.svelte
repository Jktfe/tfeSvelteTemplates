<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import MagnetGrid from '$lib/components/MagnetGrid.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/magnetgrid')!;

	// Fewer, bigger moths on a phone. Both crowds are on the page, and CSS shows the one that suits.
	const crowds = [
		{ size: 'wide', cols: 12, butterfly: { row: 5, col: 9 } },
		{ size: 'narrow', cols: 6, butterfly: { row: 4, col: 4 } }
	];
	let cat = $state(true);
	let reach = $state(3);

	const answers = ['Moth.', 'No. I mean, flap.', 'These are my evening wings.', 'I just really like lamps.', 'Ask the one on the left.'];
	let asked = $state(0);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Pointer', 'Background', 'Zero deps']}
	codeExplanation="Everything is counted in tiles, so it works at any size. Each tile asks how far away the pointer is and leans a little, and CSS slides it there. Tiles out of reach are left alone, so a big crowd stays quick. They're all inert, so they can't be pressed or read out, and whatever lies on top still works."
>
	{#snippet demo()}
		<div class="mg-demo">
			<section>
				<h3>{cat ? 'You’re the cat' : 'You’re the lamp'}</h3>
				<div class="mg-controls">
					<label><input type="checkbox" bind:checked={cat} /> Be the cat</label>
					<label>{cat ? 'How scary' : 'How bright'} <input type="range" min="2" max="6" step="0.5" bind:value={reach} /></label>
				</div>
				<div class="mg-field">
					{#each crowds as { size, cols, butterfly } (size)}
						<div class={['mg-crowd', size]}>
							<MagnetGrid {cols} rows={7} {reach} repel={cat}>
								{#snippet cell(row, col)}
									{@render moth(row === butterfly.row && col === butterfly.col, ((row * 7 + col * 5) % 9) * 12 - 48)}
								{/snippet}
							</MagnetGrid>
						</div>
					{/each}
					<div class="mg-words">
						<h4>One of us isn’t a moth</h4>
						<button type="button" onclick={() => asked++}>Ask if anybody’s a butterfly</button>
						<p role="status">{asked ? answers[(asked - 1) % answers.length] : 'They all look very dusty.'}</p>
					</div>
				</div>
			</section>

			<section>
				<h3>Dots, if you’d rather not have moths</h3>
				<MagnetGrid cols={24} rows={7} reach={5} />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>cols</code>, <code>rows</code></td><td><code>number</code></td><td><code>12</code>, <code>6</code></td><td>How many tiles across and down. They share the width, and they're always square.</td></tr>
				<tr><td><code>reach</code></td><td><code>number</code></td><td><code>3</code></td><td>How far away a tile can be and still notice the pointer, counted in tiles.</td></tr>
				<tr><td><code>repel</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Back away from the pointer, instead of gathering round it.</td></tr>
				<tr><td><code>cell</code></td><td><code>Snippet&lt;[row, col]&gt;</code></td><td>a dot</td><td>What goes in each tile. Rows and columns count from 0.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

{#snippet moth(butterfly: boolean, turn: number)}
	<svg viewBox="0 0 48 48" class={{ 'mg-butterfly': butterfly }} style:rotate="{butterfly ? 0 : turn}deg">
		{#if butterfly}
			<path d="M24 16v18M24 17q-1-8-6-10M24 17q1-8 6-10" />
			<path d="M24 22C20 8 5 5 4 14c-1 8 8 12 20 9M24 22c4-14 19-17 20-8 1 8-8 12-20 9" />
			<path d="M23 25c-11 0-16 6-12 13 6 5 12-2 13-10M25 25c11 0 16 6 12 13-6 5-12-2-13-10" />
			<path d="M12 14v.1M36 14v.1M16 33v.1M32 33v.1" stroke-width="4" />
		{:else}
			<path d="M24 15v18M24 15l-5-6M24 15l5-6" />
			<path d="M24 18C16 19 8 24 3 33c7 3 15 1 21-7M24 18c8 1 16 6 21 15-7 3-15 1-21-7" />
			<path d="M10 29q5 0 9-5M38 29q-5 0-9-5" />
		{/if}
	</svg>
{/snippet}

<style>
	.mg-demo {
		display: grid;
		gap: 2.5rem;
	}

	.mg-demo > section {
		display: grid;
		gap: 0.75rem;
		min-width: 0;
	}

	h3 {
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.mg-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 2rem;
	}

	.mg-controls label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 44px;
	}

	/* On a phone, the sign stands above the crowd. */
	.mg-field {
		display: grid;
		container-type: inline-size;
		border-radius: 1rem;
		overflow: hidden;
		background: radial-gradient(circle, #3a3222, #10151f 70%);
		color: #10151f;
	}

	.mg-field svg {
		width: 1.4em;
		fill: none;
		stroke: #cfc6b2;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mg-field .mg-butterfly {
		stroke: #d9b45b;
	}

	.mg-crowd.wide {
		display: none;
	}

	.mg-words {
		grid-row: 1;
		padding: 0.75rem;
		background: #fbf7ee;
		text-align: center;
	}

	/* With more room, the crowd and the sign share one space, with the sign on top. */
	@container (min-width: 34rem) {
		.mg-crowd,
		.mg-words {
			grid-area: 1 / 1;
		}

		.mg-crowd.wide {
			display: block;
		}

		.mg-crowd.narrow {
			display: none;
		}

		.mg-words {
			position: relative; /* Without this, the moths would be drawn over the words. */
			place-self: center;
			padding: 1.25rem 1.5rem;
			border-radius: 0.75rem;
		}
	}

	.mg-words h4 {
		font: 400 clamp(1.5rem, 7cqw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
		margin-bottom: 0.5rem;
	}

	.mg-words button {
		min-height: 44px;
		padding: 0.5rem 1rem;
		border: 1px solid #10151f;
		border-radius: 0.25rem;
		background: #10151f;
		color: #f4f1ea;
		font-weight: 600;
		cursor: pointer;
	}

	.mg-words button:focus-visible {
		outline: 3px solid #a87b2d;
		outline-offset: 3px;
	}

	.mg-words p {
		margin-top: 0.5rem;
		font-weight: 600;
	}
</style>
