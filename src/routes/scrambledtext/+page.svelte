<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ScrambledText from '$lib/components/ScrambledText.svelte';

	const shell = catalogShellPropsForSlug('/scrambledtext')!;

	const orders = ['The biscuits are behind the flour', 'Trust nobody, especially the cat', 'This message will not self-destruct'];

	const answers = ['Leftovers again', 'Something beige', 'Toast, but fancy', 'Ask your mother'];
	let asked = $state(0);

	const codeExplanation =
		"The message starts with each word's letters in the wrong order. A timer counts how many letters should be right by now, and everything after that point gets shuffled again. A word only ever uses its own letters, so it never changes width and the page around it stays still.";
</script>

<svelte:head>
	<title>ScrambledText — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Text', 'Animation', 'Reveal on scroll']} {codeExplanation}>
	{#snippet demo()}
		<div class="scd">
			<section class="orders">
				<h3>Your orders, Agent Crumb</h3>
				<ol>
					{#each orders as order, i (order)}
						<li><ScrambledText text={order} seconds={2 + i * 1.5} /></li>
					{/each}
				</ol>
				<p>Press a line to scramble it again.</p>
			</section>

			<section class="tea">
				<button type="button" onclick={() => asked++}>What's for tea?</button>
				<div class="answer">
					{#if asked}
						{#key asked}<ScrambledText text={answers[(asked - 1) % answers.length]} seconds={2} />{/key}
					{/if}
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
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The secret message.</td></tr>
				<tr><td><code>seconds</code></td><td><code>number</code></td><td><code>3</code></td><td>How long it takes to work out the whole message.</td></tr>
				<tr><td><code>--scrambled</code></td><td>CSS</td><td><code>#0d9488</code></td><td>The colour of letters that aren't right yet. Set it on whatever the words are inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.scd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
		color: var(--fg-1);
	}

	h3 {
		margin: 0 0 1.25rem;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	.orders {
		--scrambled: #4ade80;
		padding: clamp(1.25rem, 5vw, 2.5rem);
		border-radius: 0.75rem;
		background: #0c1410;
		color: #ecfdf5;
	}

	ol {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: clamp(1.125rem, 5vw, 1.75rem);
		font-weight: 600;
		line-height: 1.3;
	}

	p {
		margin: 1.5rem 0 0;
		color: #a7c4b5;
	}

	.tea {
		display: grid;
		justify-items: center;
		gap: 1rem;
	}

	.tea > button {
		padding: 0.75rem 1.5rem;
		border: 1px solid;
		border-radius: 2rem;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.answer {
		min-height: 1.3em;
		font-size: clamp(1.75rem, 8vw, 3rem);
		font-weight: 800;
		line-height: 1.3;
		text-align: center;
	}
</style>
