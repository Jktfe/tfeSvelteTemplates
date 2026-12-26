<script lang="ts">
	import ScrollReveal, { type RevealDirection } from '$lib/components/ScrollReveal.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/scrollreveal')!;

	const walk = [
		{ height: '120 m', name: 'The gate', note: 'Lift it, don’t push it.', sky: '#f6c177', land: '#7a9e5f' },
		{ height: '96 m', name: 'Gorse', note: 'Smells of coconut in the sun.', sky: '#f4b183', land: '#c9a227' },
		{ height: '71 m', name: 'The bench', note: 'Everybody stops here.', sky: '#eb9a8b', land: '#4f7f6b' },
		{ height: '48 m', name: 'Wooden steps', note: 'Ninety-one. Somebody counted.', sky: '#cf8aa0', land: '#8a6a4f' },
		{ height: '22 m', name: 'The stream', note: 'One long stride, or wet socks.', sky: '#9c86b5', land: '#3f7f93' },
		{ height: '6 m', name: 'Pebbles', note: 'Pick the flattest one.', sky: '#6f82bd', land: '#8d99a6' },
		{ height: '0 m', name: 'The sea', note: 'You made it. Boots off.', sky: '#4c6cb3', land: '#1f4e79' }
	];
	const directions: RevealDirection[] = ['up', 'down', 'left', 'right', 'scale', 'rotate'];

	let direction = $state<RevealDirection>('up');
	let distance = $state(80);

	const codeExplanation =
		'There is no scroll code here. animation-timeline: view() tells the browser to run each child’s animation by its position on screen instead of by a clock. Scroll slowly and it moves slowly. Scroll back and it reverses. Browsers without this feature show the content without the movement.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS only', 'Scroll-driven', 'Reduced motion', 'One file']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="controls">
			<div class="directions" role="group" aria-label="Direction">
				{#each directions as option (option)}
					<button aria-pressed={direction === option} onclick={() => (direction = option)}>{option}</button>
				{/each}
			</div>
			<label>
				Distance <output>{distance}px</output>
				<input type="range" min="0" max="160" step="8" bind:value={distance} disabled={direction === 'scale' || direction === 'rotate'} />
			</label>
		</div>

		<p class="hint" id="walk-hint">Scroll inside the frame to walk down to the sea. Go slowly, then go back up.</p>

		<!-- Focusable so the arrow keys can scroll it too. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="walk" role="region" aria-label="The walk to the sea" aria-describedby="walk-hint" tabindex="0">
			<ScrollReveal {direction} {distance} class="stops">
				{#each walk as stop (stop.name)}
					<article class="stop" style:--sky={stop.sky} style:--land={stop.land}>
						<span>{stop.height}</span>
						<h3>{stop.name}</h3>
						<p>{stop.note}</p>
					</article>
				{/each}
			</ScrollReveal>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>direction</code></td>
					<td><code>'up' | 'down' | 'left' | 'right' | 'scale' | 'rotate'</code></td>
					<td><code>'up'</code></td>
					<td>The way each child moves as it arrives.</td>
				</tr>
				<tr>
					<td><code>distance</code></td>
					<td><code>number</code></td>
					<td><code>48</code></td>
					<td>How far it travels, in pixels. Not used by <code>scale</code> or <code>rotate</code>.</td>
				</tr>
				<tr>
					<td><code>stagger</code></td>
					<td><code>number</code></td>
					<td><code>15</code></td>
					<td>How much later each neighbour starts, from 0 (together) to 30.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td>None</td>
					<td>Classes for the wrapper, such as your grid.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>None</td>
					<td>The elements to reveal. Each direct child moves on its own.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 24px;
		align-items: center;
	}

	.directions { display: flex; flex-wrap: wrap; gap: 6px; }

	.directions button {
		min-width: 44px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		text-transform: capitalize;
		cursor: pointer;
	}

	.directions button[aria-pressed='true'] { background: var(--fg-1); color: var(--surface); }

	label { display: grid; grid-template-columns: 1fr auto; flex: 1 1 180px; color: var(--fg-2); font-size: 0.9rem; }
	label input { grid-column: 1 / -1; width: 100%; min-height: 32px; }

	.hint { margin: 16px 0 10px; color: var(--fg-2); font-size: 0.95rem; }

	.walk {
		height: 460px;
		overflow: hidden auto;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 16px;
		background: var(--surface);
	}

	.directions button:focus-visible,
	.walk:focus-visible { outline: 2px solid var(--brand, #3b82f6); outline-offset: 2px; }

	.walk :global(.stops) { display: grid; gap: 16px; }

	.stop {
		display: grid;
		align-content: end;
		min-height: 230px;
		padding: 20px;
		border-radius: 12px;
		/* A sky, a hill, and enough shade behind the words to read them. */
		background:
			linear-gradient(transparent 10%, #0008 48%, #000a),
			radial-gradient(130% 90% at 25% 125%, var(--land) 70%, transparent 70.5%),
			linear-gradient(var(--sky), color-mix(in srgb, var(--sky), white 45%));
		color: white;
	}

	.stop span { font: 0.85rem ui-monospace, monospace; }
	.stop h3 { margin: 4px 0; font: 700 1.7rem / 1.1 Georgia, serif; }
	.stop p { margin: 0; }
</style>
