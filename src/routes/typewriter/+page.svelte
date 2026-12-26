<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Typewriter from '$lib/components/Typewriter.svelte';

	const shell = catalogShellPropsForSlug('/typewriter')!;

	let text = $state('answer every email.\ntidy my desk.\ngo to the beach.');
	let typeSpeed = $state(80);
	let pauseDuration = $state(1500);
	let loop = $state(false);
	let paused = $state(false);
	let replays = $state(0);

	const phrases = $derived(text.split('\n').filter((line) => line.trim()));

	const codeExplanation =
		"Every phrase is on the page from the start, in the same place, so there's always room for the longest. The letters that haven't been typed yet are see-through. The script moves the line between typed and not typed, one letter at a time, and waits a little longer or shorter each time, as a person would. The cursor is a border after the last typed letter, and CSS makes it blink.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Typography', 'Accessible']} {codeExplanation}>
	{#snippet demo()}
		<div class="tw-demo">
			<div class="tw-stage">
				{#key replays}
					<h3>Today I will <Typewriter {phrases} {typeSpeed} {pauseDuration} {loop} {paused} /></h3>
				{/key}
			</div>

			<div class="tw-controls">
				<label class="tw-wide">Your phrases, one on each line <textarea rows="3" bind:value={text}></textarea></label>
				<label>Time on each letter: {typeSpeed}ms <input type="range" min="20" max="240" step="20" bind:value={typeSpeed} /></label>
				<label>Pause after each phrase: {pauseDuration}ms <input type="range" min="0" max="3000" step="250" bind:value={pauseDuration} /></label>
				<label class="tw-check"><input type="checkbox" bind:checked={loop} /> Keep going round</label>
				<button type="button" onclick={() => (paused = !paused)}>{paused ? 'Start' : 'Stop'}</button>
				<button type="button" onclick={() => ((paused = false), replays++)}>Play again</button>
			</div>

			<div class="tw-postcard">
				<p class="tw-message">
					<Typewriter phrases={["Dear all, the sea is freezing, the chips are perfect, and a gull has stolen my hat. Home on Sunday. P.S. It came back for the chips."]} typeSpeed={60} />
				</p>
				<!-- A gull over the sea, and the postmark that nearly missed it. -->
				<svg viewBox="0 0 72 72" role="img" aria-label="A stamp with a gull flying over the sea">
					<rect x="14" y="2" width="54" height="66" stroke-dasharray="0 4" stroke-width="2.4" />
					<path d="M19 7h44v56H19z" />
					<path d="M27 27q8-9 14 1 7-10 15-3M41 28v3M19 47q5.5-4 11 0t11 0 11 0 11 0M19 53q5.5-4 11 0t11 0 11 0 11 0" />
					<path class="tw-postmark" d="M28 52a13 13 0 1 1-26 0 13 13 0 0 1 26 0ZM23 52a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM29 47q6-3 12 0t12 0M29 52q6-3 12 0t12 0M29 57q6-3 12 0t12 0" />
				</svg>
			</div>
			<p class="tw-note">One long phrase works too. It starts when you scroll to it, and its card never changes size.</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>phrases</code></td>
					<td><code>string[]</code></td>
					<td><code>—</code></td>
					<td>What to type, in order. It stops on the last one, so make that the one that matters.</td>
				</tr>
				<tr>
					<td><code>typeSpeed</code></td>
					<td><code>number</code></td>
					<td><code>80</code></td>
					<td>Roughly how long each letter takes, in milliseconds. Rubbing out is twice as fast.</td>
				</tr>
				<tr>
					<td><code>pauseDuration</code></td>
					<td><code>number</code></td>
					<td><code>1500</code></td>
					<td>How long each phrase stays before it's rubbed out, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>loop</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Start again after the last phrase, instead of stopping.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Stop typing and show the last phrase. Set it back to false to start again.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.tw-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}

	.tw-stage {
		display: grid;
		align-content: center;
		min-height: 16rem;
		padding: 2rem 1.5rem;
		border-bottom: 0.375rem solid #a87b2d;
		border-radius: 0.5rem;
		background: #10151f;
		color: #f4f1ea;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.75rem, 6vw, 3.25rem) / 1.2 Georgia, serif;
	}

	/* A postcard is card and ink, so it looks the same in both themes. */
	.tw-postcard {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 1.5rem;
		padding: 1.5rem;
		border: 1px solid #d8cfbd;
		border-radius: 0.25rem;
		background: #fbf7ee;
		color: #10151f;
		box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
	}

	.tw-postcard svg {
		width: clamp(4rem, 14vw, 6.5rem);
		fill: none;
		stroke: #a87b2d;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
		rotate: 3deg;
	}

	/* On a phone, the stamp goes above the words, so they get the whole width. */
	@media (max-width: 30rem) {
		.tw-postcard {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.5rem;
		}
		.tw-postcard svg {
			order: -1;
			justify-self: end;
		}
		.tw-postcard .tw-message {
			font-size: 1rem;
		}
	}

	.tw-postcard .tw-postmark {
		stroke: #10151f;
		stroke-width: 0.9;
	}

	.tw-message {
		margin: 0;
		font-family: 'Courier New', Courier, monospace;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.7;
	}

	.tw-note {
		margin: 0;
		color: var(--fg-2);
	}

	.tw-controls {
		accent-color: #a87b2d;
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

	.tw-wide {
		flex: 1 1 16rem;
	}

	.tw-check {
		display: flex;
		align-items: center;
		padding-block: 0.625rem;
	}

	textarea,
	button {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
	}

	textarea {
		resize: vertical;
	}

	button {
		cursor: pointer;
	}
</style>
