<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import FlipCard from '$lib/components/FlipCard.svelte';

	const shell = catalogShellPropsForSlug('/flipcard')!;

	const riddles = $state([
		{ question: 'What has hands, but can’t clap?', answer: 'A clock', photo: 'clock', alt: 'An old alarm clock', flipped: false },
		{ question: 'What has a spine, but no bones?', answer: 'A book', photo: 'books', alt: 'An old book, open in the middle', flipped: false },
		{ question: 'What has a tongue, but never says a word?', answer: 'A boot', photo: 'boots', alt: 'Dusty boots on a shelf', flipped: false }
	]);
	const allShown = $derived(riddles.every((riddle) => riddle.flipped));

	const codeExplanation =
		"Both sides sit in the same place, back to back, and CSS turns the pair round. backface-visibility stops you seeing a side from behind. The side facing away is also hidden with visibility, so Tab and screen readers skip it. The only script is the click that says which side should face you.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS 3D', 'Card']} {codeExplanation}>
	{#snippet demo()}
		<div class="fcd">
			<section>
				<h3>Three riddles</h3>
				<div class="fcd-riddles">
					{#each riddles as riddle (riddle.answer)}
						<FlipCard bind:flipped={riddle.flipped} label="Turn over: {riddle.question}">
							{#snippet front()}
								<div class="fcd-riddle">{riddle.question}</div>
							{/snippet}
							{#snippet back()}
								<figure>
									<img src={asset(`/img/photos/${riddle.photo}.webp`)} alt={riddle.alt} />
									<figcaption>{riddle.answer}</figcaption>
								</figure>
							{/snippet}
						</FlipCard>
					{/each}
				</div>
				<button type="button" onclick={() => riddles.forEach((riddle) => (riddle.flipped = !allShown))}>
					{allShown ? 'Hide the answers' : 'I give up'}
				</button>
			</section>

			<section>
				<h3>Wish you were here</h3>
				<div class="fcd-postcard">
					<FlipCard label="Turn the postcard over">
						{#snippet front()}
							<img src={asset('/img/photos/duck.webp')} alt="A white duck, looking pleased with itself" />
						{/snippet}
						{#snippet back()}
							<div class="fcd-message">
								<p>
									The lake is freezing, the sandwiches were perfect, and this one has my hat.<br />
									See you Tuesday!
								</p>
								<address>
									To: You<br />
									<a href="/components">All the components</a><br />
									The Internet
								</address>
							</div>
						{/snippet}
					</FlipCard>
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
					<td><code>front</code>, <code>back</code></td>
					<td><code>Snippet</code></td>
					<td><code>—</code></td>
					<td>What's on each side.</td>
				</tr>
				<tr>
					<td><code>flipped</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Whether the back is showing. Use <code>bind:flipped</code> to turn it over yourself.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Turn over'</code></td>
					<td>What screen readers call the button in the corner.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.fcd,
	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}

	.fcd {
		gap: 2.5rem;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.fcd-riddles {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}
	/* All three in a row, or one under another. Never two and a spare. */
	@media (min-width: 40rem) {
		.fcd-riddles {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	/* The cards look the same in both themes. */
	.fcd-riddle,
	figure {
		min-height: 18rem;
		margin: 0;
		border-radius: 0.75rem;
	}

	.fcd-riddle {
		display: grid;
		place-content: center;
		box-sizing: border-box;
		padding: 1.5rem 1.25rem 3.5rem;
		/* A gold line, a little way in from the edge. */
		outline: 1px solid #d9b45b;
		outline-offset: -0.75rem;
		background: #10151f;
		color: #f4f1ea;
		font: 1.5rem / 1.3 Georgia, serif;
		text-align: center;
		text-wrap: balance;
	}

	figure {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		overflow: hidden;
		border: 1px solid #a87b2d;
		background: #fbf7ee;
		color: #10151f;
	}

	figure img {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: cover;
	}

	figcaption {
		padding: 1rem 3.5rem 1rem 1rem; /* Room for the button. */
		font: 1.5rem / 1.3 Georgia, serif;
	}

	.fcd-postcard {
		width: min(30rem, 100%);
	}

	.fcd-postcard img {
		display: block;
		width: 100%;
		min-height: 100%; /* On a phone the message is taller, and the photo grows to match. */
		aspect-ratio: 3 / 2;
		border: 0.6rem solid #fbf7ee; /* The white edge of a photograph. */
		border-radius: 0.25rem;
		box-sizing: border-box;
		object-fit: cover;
		object-position: 50% 30%;
	}

	.fcd-message {
		display: grid;
		/* Side by side, or one under the other when the text is large. */
		grid-template-columns: repeat(auto-fit, minmax(min(7rem, 100%), 1fr));
		gap: 1rem;
		align-items: center;
		padding: 1rem 1rem 3.25rem;
		border-radius: 0.25rem;
		background: #fbf7ee;
		color: #10151f;
		font: 1.05rem / 1.45 Georgia, serif;
	}

	.fcd-message > * {
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}

	.fcd-message address {
		padding-left: 1rem;
		border-left: 1px solid #a87b2d;
		font-style: normal;
	}

	.fcd-message a {
		color: #8a6a1c;
	}

	section > button {
		justify-self: start;
		padding: 0.625rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}
</style>
