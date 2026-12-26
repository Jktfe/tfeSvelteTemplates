<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import TrueFocus from '$lib/components/TrueFocus.svelte';

	const shell = catalogShellPropsForSlug('/truefocus')!;

	let text = $state('Look a little closer');
	let cycleDuration = $state(700);
	let blur = $state(0.12);
	let replays = $state(0);

	const codeExplanation =
		'Each word is a span. While the phrase plays, one span at a time is called --in-focus, and the rest are blurred. The frame is attached to that name with CSS anchor positioning, so when the name moves, the frame slides after it. At the end the name goes to the whole phrase, and the frame opens around it. The script only decides whose turn it is.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Anchor positioning', 'Typography']} {codeExplanation}>
	{#snippet demo()}
		<div class="tf-demo">
			<div class="tf-stage">
				{#key replays}
					<h3><TrueFocus {text} {cycleDuration} blur="{blur}em" color="var(--accent)" /></h3>
				{/key}
				<p>Point at a word to focus on it.</p>
			</div>

			<div class="tf-controls">
				<label class="tf-wide">Your words <input type="text" bind:value={text} maxlength="60" /></label>
				<label>Time on each word: {cycleDuration}ms <input type="range" min="300" max="1500" step="100" bind:value={cycleDuration} /></label>
				<label>Blur: {blur}em <input type="range" min="0" max="0.3" step="0.02" bind:value={blur} /></label>
				<button type="button" onclick={() => replays++}>Play again</button>
			</div>

			<div class="tf-stage tf-poem">
				<p class="tf-lines">
					<TrueFocus text="Slow down. The kettle is on, the rain is loud, and nobody needs you yet." cycleDuration={500} color="#f59e0b" />
				</p>
				<p>It follows the words onto a new line, and starts when you scroll to it.</p>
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
					<td>The phrase.</td>
				</tr>
				<tr>
					<td><code>cycleDuration</code></td>
					<td><code>number</code></td>
					<td><code>700</code></td>
					<td>How long each word stays in focus, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'currentColor'</code></td>
					<td>Colour of the frame. Any CSS colour.</td>
				</tr>
				<tr>
					<td><code>blur</code></td>
					<td><code>string</code></td>
					<td><code>'0.12em'</code></td>
					<td>How blurred the other words are, as a CSS length. Use 0 to leave them sharp.</td>
				</tr>
				<tr>
					<td><code>loop</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Keep going round, instead of stopping after one pass.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.tf-demo {
		display: grid;
		gap: 1.5rem;
	}

	.tf-stage {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 1.5rem;
		min-height: 16rem;
		padding: 2rem 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		text-align: center;
	}

	h3 {
		margin: 0;
		font-size: clamp(1.75rem, 6vw, 3.25rem);
		font-weight: 700;
		line-height: 1.4;
	}

	.tf-stage p {
		margin: 0;
		color: var(--fg-2);
	}

	.tf-stage .tf-lines {
		max-width: 22ch;
		color: var(--fg-1);
		font-size: 1.75rem;
		font-weight: 600;
		line-height: 1.6;
	}

	.tf-controls {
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

	.tf-wide {
		flex: 1 1 16rem;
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
