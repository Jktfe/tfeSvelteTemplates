<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import RatingStars from '$lib/components/RatingStars.svelte';

	const shell = catalogShellPropsForSlug('/ratingstars')!;

	// A cat reviews cardboard boxes. You rate the next one.
	const reviews = [
		{ box: 'Shoe box', stars: 4.3, words: 'Fits exactly one of me.' },
		{ box: 'Washing machine box', stars: 5, words: 'A palace. Do not recycle.' },
		{ box: 'Birthday box', stars: 1, words: 'Somebody put a present in it.' }
	];

	let rating = $state(0);
	let smugness = $state(8);

	const codeExplanation =
		'To give a rating, each star is a real radio button, so keyboards and forms work by themselves, and the filling is plain CSS. To show one, add readonly: it becomes a single picture that can be part filled.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Accessible']} {codeExplanation}>
	{#snippet demo()}
		<div class="rating-demo">
			<section>
				<h3>Boxes, reviewed by a cat</h3>
				<ul class="reviews">
					{#each reviews as review (review.box)}
						<li>
							<span><strong>{review.box}.</strong> {review.words}</span>
							<RatingStars label={review.box} value={review.stars} readonly />
						</li>
					{/each}
				</ul>
			</section>

			<section>
				<h3>The next box</h3>
				<form onsubmit={(event) => event.preventDefault()}>
					<RatingStars label="Rate this box" name="box" bind:value={rating} />
					<p role="status">{['Not sat in yet.', 'Has a present in it.', 'Too big.', 'It will do.', 'Snug.', 'Perfect. Do not move me.'][rating]}</p>
					<button type="reset">Start again</button>
				</form>
			</section>

			<section>
				<h3>Ten stars, and larger</h3>
				<div style="font-size: 1.3rem"><RatingStars label="Smugness out of ten" max={10} bind:value={smugness} /></div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Rating'</code></td><td>What is being rated.</td></tr>
				<tr><td><code>value</code></td><td><code>number</code></td><td><code>0</code></td><td>The rating. Bindable. 0 means none.</td></tr>
				<tr><td><code>max</code></td><td><code>number</code></td><td><code>5</code></td><td>How many stars.</td></tr>
				<tr><td><code>readonly</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Show a rating, part stars and all.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>none</td><td>The answer's name in a form.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.rating-demo { display: grid; gap: 2rem; }
	.rating-demo h3 { font-size: 0.95rem; margin: 0 0 0.6rem; color: var(--fg-1); }
	.reviews { list-style: none; padding: 0; margin: 0; border-top: 1px solid var(--border); }
	.reviews li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--border);
	}
	form { display: grid; justify-items: start; gap: 0.5rem; }
	form p { margin: 0; min-height: 1.5em; }
	form > button {
		min-height: 2.75rem;
		padding: 0 1rem;
		font: inherit;
		color: inherit;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		cursor: pointer;
	}
</style>
