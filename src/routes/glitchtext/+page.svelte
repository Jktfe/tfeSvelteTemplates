<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import GlitchText from '$lib/components/GlitchText.svelte';

	const shell = catalogShellPropsForSlug('/glitchtext')!;

	let text = $state('Please stand by');
	let strength = $state(0.06);
	let loop = $state(false);
	let replays = $state(0);

	const codeExplanation =
		'There are two copies of the text, one on top of the other. clip-path shows the top of one and the bottom of the other, so together they look like one piece of text. A CSS animation keeps moving the cut and sliding the halves apart, and text-shadow adds the two colours. The script only notices when the text is on screen.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS only movement', 'Typography']} {codeExplanation}>
	{#snippet demo()}
		<div class="gt-demo">
			<div class="gt-stage gt-screen">
				{#key replays}
					<h3><GlitchText {text} strength="{strength}em" {loop} /></h3>
				{/key}
				<p>We'll be back after this short break.</p>
			</div>

			<div class="gt-controls">
				<label class="gt-wide">Your words <input type="text" bind:value={text} maxlength="60" /></label>
				<label>Strength: {strength}em <input type="range" min="0.02" max="0.2" step="0.02" bind:value={strength} /></label>
				<label class="gt-check"><input type="checkbox" bind:checked={loop} /> Keep glitching</label>
				<button type="button" onclick={() => replays++}>Play again</button>
			</div>

			<div class="gt-stage">
				<div class="gt-tapes">
					<button type="button"><GlitchText text="Rewind" /></button>
					<button type="button"><GlitchText text="Play" strength="0.1em" colors={['#22c55e', '#f97316']} /></button>
					<button type="button"><GlitchText text="Eject" strength="0.16em" colors={['#3b82f6', '#ef4444']} /></button>
				</div>
				<p>Point at a button, or press Tab to reach it. Each has its own strength and colours.</p>
				<p class="gt-prose">
					It works in the middle of a sentence too, even inside
					<a href="#cp-api-title"><GlitchText text="a link" strength="0.1em" /></a>.
				</p>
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
					<td><code>text</code></td>
					<td><code>string</code></td>
					<td><code>—</code></td>
					<td>The words.</td>
				</tr>
				<tr>
					<td><code>strength</code></td>
					<td><code>string</code></td>
					<td><code>'0.06em'</code></td>
					<td>How far the halves slip, as a CSS length. Use em, so it grows with the text.</td>
				</tr>
				<tr>
					<td><code>colors</code></td>
					<td><code>[string, string]</code></td>
					<td><code>['#00e5ff', '#ff00c8']</code></td>
					<td>The two colours that bleed from the edges. Any CSS colours.</td>
				</tr>
				<tr>
					<td><code>loop</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Glitch again every few seconds, instead of only once.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.gt-demo {
		display: grid;
		gap: 1.5rem;
	}

	.gt-stage {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 1.5rem;
		min-height: 16rem;
		padding: 2rem 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		text-align: center;
	}

	/* An old television, with faint lines across the screen. It stays dark in both themes. */
	.gt-screen {
		background:
			repeating-linear-gradient(rgb(0 0 0 / 0.25) 0 2px, transparent 2px 4px),
			radial-gradient(circle, #27324a, #0b1020);
		color: #f8fafc;
	}

	h3 {
		margin: 0;
		font-size: clamp(2rem, 8vw, 4.5rem);
		font-weight: 800;
		line-height: 1.1;
	}

	.gt-stage p {
		margin: 0;
		color: var(--fg-2);
	}

	.gt-screen p {
		color: #cbd5e1;
	}

	.gt-stage .gt-prose {
		color: var(--fg-1);
		font-size: 1.125rem;
	}

	.gt-prose a {
		color: inherit;
		text-decoration: underline;
	}

	.gt-tapes {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 1rem;
	}

	.gt-tapes button {
		padding: 0.75rem 1.5rem;
		font-size: 1.5rem;
		font-weight: 700;
	}

	.gt-controls {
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

	.gt-wide {
		flex: 1 1 16rem;
	}

	.gt-check {
		display: flex;
		align-items: center;
		padding-block: 0.625rem;
	}

	input[type='text'],
	button {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
	}

	button {
		cursor: pointer;
	}
</style>
