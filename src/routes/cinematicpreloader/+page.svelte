<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import CinematicPreloader from '$lib/components/CinematicPreloader.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/cinematicpreloader')!;

	const curtains = { Ink: '#18181b', Velvet: '#7f1d1d', Midnight: '#1e1b4b' };
	let color = $state(curtains.Velvet);
	let duration = $state(2400);
	let plays = $state(0);
	let fullScreen = $state(0);

	const codeExplanation =
		"The curtain is an ordinary element lying over your page, and CSS animations do the rest. Each number shows for a third of the time while a hand sweeps round behind it. Then the curtain slides up out of the way. Because no script is needed to lift it, it can't get stuck. When JavaScript is running, it tidies the curtain away afterwards, and lets people skip it.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#if fullScreen}
	{#key fullScreen}
		<CinematicPreloader {color} {duration}><span></span></CinematicPreloader>
	{/key}
{/if}

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS only', 'Full screen']} {codeExplanation}>
	{#snippet demo()}
		<div class="cp-demo">
			<div class="cp-controls">
				<fieldset>
					<legend>Curtain</legend>
					{#each Object.entries(curtains) as [name, value] (name)}
						<label><input type="radio" name="curtain" {value} bind:group={color} />{name}</label>
					{/each}
				</fieldset>
				<label>Countdown: {(duration / 1000).toFixed(1)}s <input type="range" min="900" max="4500" step="300" bind:value={duration} /></label>
			</div>

			<!-- This box stands in for the window, so the curtain stays inside it. -->
			<div class="cp-window">
				{#key plays}
					<CinematicPreloader {color} {duration}>
						<div class="cp-page">
							<small>Tonight only</small>
							<h3>The Lighthouse Cat</h3>
							<p>One cat. One lamp. No sleep.</p>
						</div>
					</CinematicPreloader>
				{/key}
			</div>

			<div class="cp-buttons">
				<button type="button" onclick={() => plays++}>Play again</button>
				<button type="button" onclick={() => fullScreen++}>Play it full size</button>
				<span>Click the curtain, or press any key, to skip it.</span>
			</div>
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
					<td>Your page.</td>
				</tr>
				<tr>
					<td><code>duration</code></td>
					<td><code>number</code></td>
					<td><code>2400</code></td>
					<td>How long the countdown lasts, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#18181b'</code></td>
					<td>Colour of the curtain. The numbers are white, so pick a dark one.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.cp-demo {
		display: grid;
		gap: 1.25rem;
	}

	.cp-controls,
	.cp-buttons,
	fieldset {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
		color: var(--fg-2);
	}

	fieldset {
		gap: 0.5rem 1rem;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		float: left;
		padding: 0;
	}

	label {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.cp-window {
		height: 24rem;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		transform: translateZ(0); /* Traps position: fixed inside this box. */
	}

	.cp-page {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.5rem;
		height: 100%;
		padding: 1rem;
		background: radial-gradient(circle at 50% 120%, #fbbf24, #b45309 35%, #1c1917 75%);
		color: #fffbeb;
		text-align: center;
	}

	h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(2rem, 8vw, 4rem);
		line-height: 1.1;
		text-transform: uppercase;
	}

	.cp-page p {
		margin: 0;
	}

	button {
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}
</style>
