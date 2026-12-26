<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ScratchToReveal from '$lib/components/ScratchToReveal.svelte';

	const shell = catalogShellPropsForSlug('/scratchtoreveal')!;

	let fortune = $state(0);
	let rounds = $state(0);

	const fortunes = [
		{ photo: 'umbrella', alt: 'A blue umbrella from below', words: 'You will carry an umbrella all day. It will not rain.' },
		{ photo: 'key', alt: 'An old iron key', words: 'It’s in your other coat.' },
		{ photo: 'food-tea', alt: 'A glass cup of black tea, from above', words: 'Your next cup of tea will be the perfect temperature.' },
		{ photo: 'watch', alt: 'A silver watch hanging from a wooden rail', words: 'You will be early, by accident. Tell everyone.' }
	];
	const jokes = [
		{ question: 'What do you call a sleeping dinosaur?', answer: 'A dino-snore.', color: '#dcbf74' },
		{ question: 'What cheese is made backwards?', answer: 'Edam.', color: '#c9ced4' },
		{ question: 'Why did the scarecrow win a prize?', answer: 'He was outstanding in his field.', color: '#d9ab8b' }
	];

	const codeExplanation =
		"The coating is an SVG drawn over the content, with a mask. White parts of a mask show and black parts are cut away, so each scratch is a thick black line in the mask. An invisible grid of 144 dots keeps score: every dot a scratch passes over is ticked off. When half are gone and you let go, CSS fades out the rest. Until then the content is inert, so Tab and screen readers can't reach it early. The button does the same for anyone who can't scratch.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'Touch', 'Accessible']} {codeExplanation}>
	{#snippet demo()}
		<div class="str-demo">
			<section>
				<h3>Today's fortune</h3>
				<div class="str-ticket">
					<!-- A new key makes a new card, with a fresh coating. -->
					{#key fortune}
						<ScratchToReveal label="Scratch for your fortune" color="#dcbf74">
							<div class="str-fortune">
								<img src={asset(`/img/photos/${fortunes[fortune].photo}.webp`)} alt={fortunes[fortune].alt} />
								<p>{fortunes[fortune].words}</p>
							</div>
						</ScratchToReveal>
					{/key}
				</div>
				<button type="button" onclick={() => (fortune = (fortune + 1) % fortunes.length)}>Try another card</button>
			</section>

			<section>
				<h3>Terrible jokes</h3>
				<p>Gold, silver and bronze. We're sorry in advance.</p>
				<ul>
					{#each jokes as joke (joke.question)}
						<li>
							<strong>{joke.question}</strong>
							<div class="str-ticket">
								{#key rounds}
									<ScratchToReveal label="The answer" buttonLabel="I give up" color={joke.color} brush={36}>
										<p class="str-answer">{joke.answer}</p>
									</ScratchToReveal>
								{/key}
							</div>
						</li>
					{/each}
				</ul>
				<button type="button" onclick={() => rounds++}>Cover them up again</button>
			</section>

			<p class="str-note">
				<strong>This isn't security.</strong> The coating only covers things on the screen. What's underneath is already in the page, and anyone can find it. If a prize or a code is worth something, choose it on your server, and send it only when it's been won.
			</p>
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
					<td>What's under the coating.</td>
				</tr>
				<tr>
					<td><code>open</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Whether the coating has gone. Use bind:open to follow it. For a new card, use {'{#key}'}.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Scratch here'</code></td>
					<td>The words on the coating. They fade as soon as someone starts to scratch.</td>
				</tr>
				<tr>
					<td><code>buttonLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Show me'</code></td>
					<td>The button for people who can't scratch, or would rather not.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#b8c0cc'</code></td>
					<td>Colour of the coating. The words on it are dark, so pick a light one.</td>
				</tr>
				<tr>
					<td><code>brush</code></td>
					<td><code>number</code></td>
					<td><code>44</code></td>
					<td>How wide each scratch is, in pixels.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.str-demo {
		display: grid;
		gap: 2.5rem;
	}

	section {
		display: grid;
		gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	p {
		margin: 0;
		color: var(--fg-2);
	}

	.str-ticket {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}

	.str-fortune {
		position: relative;
		height: 22rem;
		overflow: hidden;
		border-radius: inherit;
	}

	.str-fortune img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.str-fortune p {
		position: absolute;
		inset: auto auto 1rem 1rem;
		max-width: min(22rem, 100% - 2rem);
		box-sizing: border-box;
		padding: 0.75rem 1rem;
		background: #fbf7ee;
		color: #10151f;
		font: 1.375rem / 1.25 Georgia, serif;
		text-wrap: balance;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
		gap: 1.5rem 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid; /* Lines the cards up. */
		row-gap: 0.75rem;
	}

	li .str-ticket {
		display: grid;
	}

	.str-answer {
		display: grid;
		place-content: center;
		box-sizing: border-box;
		height: 100%;
		min-height: 10rem;
		padding: 1rem;
		color: var(--fg-1);
		font: 1.375rem / 1.25 Georgia, serif;
		text-align: center;
	}

	button {
		justify-self: start;
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	.str-note {
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
</style>
