<script lang="ts">
	import ClickSpark from '$lib/components/ClickSpark.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/clickspark')!;

	const story = [
		"There's something inside this rock. Hit it.",
		'It felt that.',
		'A crack!',
		'Something is moving in there.',
		'Nearly…',
		'It was a potato.'
	];
	let hits = $state(0);
	const open = $derived(hits === story.length - 1);

	const things = [
		{ name: 'A bell', shape: 'star', color: '#a87b2d', count: 10, distance: 80, lines: 'M12 35c4-3 3-9 4-14 1-6 4-9 8-9s7 3 8 9c1 5 0 11 4 14ZM24 12V8M20 35a4 4 0 0 0 8 0' },
		{ name: 'A fish', shape: 'dot', color: '#5b82b5', count: 16, distance: 80, lines: 'M6 24c8-13 22-13 30 0-8 13-22 13-30 0M36 24l8-8v16ZM14 21v.1M22 17c3 4 3 10 0 14' },
		{ name: 'A cactus', shape: 'plus', color: '#3f9179', count: 10, distance: 130, lines: 'M20 40V12a4 4 0 0 1 8 0v28M20 28h-4a5 5 0 0 1-5-5v-6M28 24h4a5 5 0 0 0 5-5v-5M12 40h24' }
	] as const;

	const codeExplanation =
		'A click bubbles up from the button to ClickSpark, which draws a ring of sparks where the pointer was. Each spark is turned to face its own way, and CSS flies it straight ahead. The sparks live in a popover, which the browser puts on top of everything else, so nothing cuts them off.';
</script>

<svelte:head>
	<title>ClickSpark — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Click', 'Popover']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="quarry">
				<h3>A mysterious rock</h3>
				<ClickSpark>
					<button
						type="button"
						class={['rock', { open }]}
						aria-label={open ? 'Put it back' : 'Hit the rock'}
						onclick={() => (hits = open ? 0 : hits + 1)}
					>
						{#if open}
							<svg class="drawing potato" viewBox="0 0 100 80" aria-hidden="true">
								<path d="M20 58C8 44 16 22 38 20c10-1 16-8 30-5 20 4 30 25 18 40-9 12-24 7-36 12-12 4-22 1-30-9ZM34 38l4 2M62 30l5 1M66 52l4-3M44 56l3 3" />
							</svg>
						{:else}
							<svg class="drawing" viewBox="0 0 100 80" aria-hidden="true">
								<path class="stone" d="M8 74 2 48 18 20 44 5 74 12 95 38 97 64 88 75Z" />
								<path class="shade" d="M8 74 2 48 18 20 30 44 24 75Z" />
								{#each ['M44 5 50 24 42 36', 'M42 36 56 48 50 62', 'M50 24 68 30 76 24', 'M50 62 60 75'].slice(0, hits) as crack (crack)}
									<path class="crack" d={crack} />
								{/each}
							</svg>
						{/if}
					</button>
				</ClickSpark>
				<p role="status">{story[hits]}</p>
			</section>

			<section>
				<h3>Other things to poke</h3>
				<div class="things">
					{#each things as { name, shape, color, count, distance, lines } (name)}
						<ClickSpark {shape} {color} {count} {distance}>
							<button type="button" aria-label={name}>
								<svg class="drawing" viewBox="0 0 48 48" aria-hidden="true"><path d={lines} /></svg>
							</button>
						</ClickSpark>
					{/each}
				</div>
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
					<td>What people click.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#f59e0b'</code></td>
					<td>Any CSS colour.</td>
				</tr>
				<tr>
					<td><code>shape</code></td>
					<td><code>'line' | 'dot' | 'plus' | 'star'</code></td>
					<td><code>'line'</code></td>
					<td>What each spark looks like.</td>
				</tr>
				<tr>
					<td><code>count</code></td>
					<td><code>number</code></td>
					<td><code>10</code></td>
					<td>How many sparks fly each time.</td>
				</tr>
				<tr>
					<td><code>distance</code></td>
					<td><code>number</code></td>
					<td><code>80</code></td>
					<td>How far they fly, in pixels.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		gap: 2rem;
	}

	h3 {
		margin: 0 0 1rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.quarry {
		padding: 1.5rem;
		border-radius: 1rem;
		background: linear-gradient(#26324a, #10151f);
		color: #f4f1ea;
		text-align: center;
	}
	.quarry p {
		min-height: 3em;
		margin: 1rem 0 0;
		font-size: 1.125rem;
	}

	button {
		border: 0;
		background: none;
		cursor: pointer;
		touch-action: manipulation; /* So quick taps don't zoom in. */
	}
	button:focus-visible {
		border-radius: 1rem;
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}

	.rock {
		width: min(16rem, 100%);
		aspect-ratio: 5 / 4;
		color: inherit;
	}
	/* Ink lines on the night, with a gold crack. */
	.drawing {
		fill: none;
		stroke: currentColor;
		stroke-width: 1;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.stone {
		fill: #2a3348;
	}
	.shade {
		fill: #1b2233;
	}
	.crack {
		stroke: #d9b45b;
		stroke-width: 1.4;
	}

	.things {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 2rem;
	}
	.things svg {
		display: block;
		width: 5rem;
		stroke-width: 1.3;
	}

	@media (prefers-reduced-motion: no-preference) {
		button:active {
			transform: scale(0.94);
		}
	}
</style>
