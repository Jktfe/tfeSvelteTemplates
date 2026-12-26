<script lang="ts">
	import ConfettiBurst from '$lib/components/ConfettiBurst.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/confettiburst')!;

	let confetti: ConfettiBurst;
	let words: ConfettiBurst;

	const wins = $state([
		{ words: 'Got out of bed', done: false },
		{ words: 'Found the other sock', throws: ['the other sock', 'sock'], done: false },
		{ words: 'Ate a vegetable', throws: ['carrot', 'leek', 'pea', 'pea', 'pea'], done: false },
		{ words: 'Replied to one email', throws: ['Kind regards', 'Best wishes', 'Thanks!'], done: false },
		{ words: 'Ignored the other 412', done: false }
	]);
	const finished = $derived(wins.every((win) => win.done));

	function celebrate(event: Event, throws?: string[]) {
		if (!(event.currentTarget as HTMLInputElement).checked) return;
		(throws ? words : confetti).fire(event.currentTarget as Element, throws);
		if (finished) confetti.fire();
	}

	const codeExplanation =
		'Every piece gets its own random angle, speed and spin, and CSS does the flying. One animation carries it across, and another takes it up and brings it down, so it travels in a curve. The pieces live in a popover, which the browser puts on top of everything else, and they are removed when they have landed.';
</script>

<svelte:head>
	<title>ConfettiBurst — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ConfettiBurst bind:this={confetti} />
<!-- Words are bigger than paper, so it throws fewer of them. -->
<div class="words"><ConfettiBurst bind:this={words} count={24} /></div>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Celebration', 'Popover']} {codeExplanation}>
	{#snippet demo()}
		<section class="wins">
			<h3>Today's big wins</h3>
			<ul>
				{#each wins as win (win.words)}
					<li>
						<label>
							<input type="checkbox" bind:checked={win.done} onchange={(event) => celebrate(event, win.throws)} />
							{win.words}
						</label>
					</li>
				{/each}
			</ul>
			<p role="status">{finished ? 'What a day. Go back to bed.' : 'Tick one off. You deserve it.'}</p>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>count</code></td>
					<td><code>number</code></td>
					<td><code>100</code></td>
					<td>How many pieces to throw each time.</td>
				</tr>
				<tr>
					<td><code>colors</code></td>
					<td><code>string[]</code></td>
					<td>gold, cream, red, green and blue</td>
					<td>The colours of the paper.</td>
				</tr>
				<tr>
					<td><code>fire(from?, emoji?)</code></td>
					<td>function</td>
					<td>—</td>
					<td>Throws the confetti. <code>from</code> is the element it bursts from, or the middle of the screen if you leave it out. <code>emoji</code> is a list of things to throw instead of paper.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.wins {
		padding: clamp(1rem, 5vw, 2.5rem);
		border: 1px solid #d8cfbd;
		border-radius: 0.5rem;
		background: #fbf7ee;
		color: #10151f;
		color-scheme: light; /* The paper stays light in the dark, so its boxes do too. */
	}

	.words {
		font: italic 700 1rem Georgia, serif;
		white-space: nowrap;
	}
	/* Gold, red, and ink. The ink turns pale on a dark page, or it would disappear. */
	.words :global(span) {
		color: #a87b2d;
	}
	.words :global(span:nth-child(3n + 1)) {
		color: #a63c2c;
	}
	.words :global(span:nth-child(3n + 2)) {
		color: light-dark(#10151f, #b9a878);
	}

	h3 {
		margin: 0 0 1rem;
		font: 400 1.75rem/1.25 Georgia, serif;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li + li {
		border-top: 1px solid #d8cfbd;
	}

	label {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding-block: 0.9rem;
		font-size: 1.125rem;
		cursor: pointer;
		overflow-wrap: anywhere;
	}
	label:has(:checked) {
		text-decoration: line-through;
	}

	input {
		flex: none;
		width: 1.75rem;
		height: 1.75rem;
		accent-color: #8a6a1c;
		cursor: pointer;
	}
	input:focus-visible {
		outline: 3px solid #10151f;
		outline-offset: 3px;
	}

	p {
		margin: 1rem 0 0;
		font: italic 1.125rem/1.5 Georgia, serif;
	}
</style>
