<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import MeshGradient from '$lib/components/MeshGradient.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/meshgradient')!;

	const moods = {
		'Northern lights': ['#0a0a1a', '#0f7a4d', '#0e7490', '#1d4ed8', '#0f766e', '#6d28d9', '#15803d', '#0369a1'],
		'Last bus home': ['#1e1033', '#be123c', '#c2410c', '#a21caf', '#7e22ce', '#b91c1c'],
		'Deep end': ['#082f49', '#0369a1', '#0f766e', '#1d4ed8', '#155e75'],
		'Bramble jam': ['#2e0a24', '#9d174d', '#6b21a8', '#be123c', '#4c1d95']
	};
	let mood = $state<keyof typeof moods>('Northern lights');
	let speed = $state(1);
	let mine = $derived([...moods[mood]]);

	let paused = $state(false);
</script>

<svelte:head>
	<title>MeshGradient — TFE / Svelte Templates</title>
	<meta name="description" content="Soft pools of colour that flow behind your words. CSS only, with nothing to install." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS-only', 'Ambient', 'Animated']}
	codeExplanation="Each colour is a big circle that fades out towards its edge. Two CSS animations move it, one sideways and one up and down, and they take different times. So it wanders, and the pattern takes a long while to repeat."
>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="mesh-demo">
			<MeshGradient {paused} colors={mine} {speed} class="stage">
				<div class="words">
					<strong>{mood}</strong>
					<p>Mix your own below. Deep colours keep the words easy to read.</p>
				</div>
			</MeshGradient>

			<div class="moods">
				{#each Object.keys(moods) as (keyof typeof moods)[] as name (name)}
					<button type="button" aria-pressed={mood === name} onclick={() => (mood = name)}>{name}</button>
				{/each}
			</div>

			<div class="controls">
				<fieldset>
					<legend>Colours, starting with the back</legend>
					{#each mine as color, i (i)}
						<input type="color" value={color} aria-label={i ? `Colour ${i + 1}` : 'Back colour'} oninput={(event) => (mine = mine.with(i, event.currentTarget.value))} />
					{/each}
				</fieldset>
				<label>Speed: {speed}×<input type="range" min="0" max="4" step="0.25" bind:value={speed} /></label>
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr></thead>
			<tbody>
				<tr><td><code>colors</code></td><td><code>string[]</code></td><td>Northern lights</td><td>The first fills the back. Each of the others is a pool that floats about on it.</td></tr>
				<tr><td><code>speed</code></td><td><code>number</code></td><td><code>1</code></td><td><code>2</code> is twice as fast.</td></tr>
				<tr><td><code>paused</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Holds the colours still.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>What goes on top.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.mesh-demo {
		display: grid;
		gap: 16px;
	}
	.mesh-demo :global(.stage) {
		display: grid;
		align-items: end;
		min-height: 24rem;
		border-radius: 16px;
	}
	.words {
		padding: 24px;
	}
	.words strong {
		font-size: clamp(2rem, 7vw, 3.5rem);
		line-height: 1.1;
	}
	.words p {
		margin: 8px 0 0;
		color: inherit;
	}
	.moods {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.moods button {
		min-height: 44px;
		padding: 0 16px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}
	.moods button[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-on);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 16px 32px;
		color: var(--fg-2);
	}
	.controls fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.controls input[type='color'] {
		width: 44px;
		height: 44px;
		padding: 2px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		cursor: pointer;
	}
	.controls label {
		display: grid;
		gap: 8px;
		align-content: start;
	}
</style>
