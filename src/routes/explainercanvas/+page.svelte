<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ExplainerCanvas from '$lib/components/ExplainerCanvas.svelte';

	const shell = catalogShellPropsForSlug('/explainercanvas')!;

	const clues = [
		{ id: 'goose', title: 'The goose', photo: 'goose', x: 265, y: 0, links: ['kitchen', 'door', 'bread'], words: 'Found in the kitchen on Tuesday at five past nine. It has declined to comment.' },
		{ id: 'kitchen', title: 'The kitchen', photo: 'kitchen', x: 0, y: 20, links: ['clock'], words: 'One chair overturned. One loaf missing. No apology.' },
		{ id: 'door', title: 'The back door', photo: 'door', x: 530, y: 25, links: ['key'], words: 'Not forced. A goose can’t do handles, so somebody opened it.' },
		{ id: 'clock', title: 'The alarm clock', photo: 'clock', x: 10, y: 260, links: ['you'], words: 'Set for five to nine, on a day off. Somebody had plans.' },
		{ id: 'bread', title: 'The missing loaf', photo: 'food-bread', x: 255, y: 235, links: ['boots'], words: 'Crumbs, all the way from the pond to the back step. Cut into slices, so we can rule out the goose.' },
		{ id: 'key', title: 'The spare key', photo: 'key', x: 520, y: 265, links: ['boots'], words: 'It lives under the third flowerpot. Only the family knows that, and now the goose.' },
		{ id: 'boots', title: 'The muddy boots', photo: 'boots', x: 395, y: 490, links: ['you'], words: 'Pond mud, still wet. Everybody says they belong to somebody else.' },
		{ id: 'you', title: 'You', photo: '', x: 130, y: 480, links: ['goose'], words: 'You like geese. You knew about the flowerpot. And you’ve just read the whole file, to see how much we know.' }
	];

	// The same idea with nothing but words. The cards don't need pictures.
	const tea = [
		{ id: 'kettle', title: 'Boil the kettle', x: 0, y: 0, links: ['forget'], words: 'Fill it first. We learnt that together.' },
		{ id: 'forget', title: 'Wander off', x: 290, y: 60, links: ['kettle', 'tea'], words: 'You only went to look at one thing.' },
		{ id: 'tea', title: 'Make the tea', x: 580, y: 0, words: 'Third time’s the charm.' }
	];

	const codeExplanation =
		'Each card is a <details>, which the browser can open by itself, so the whole board works before any JavaScript arrives. The board is a box you scroll. The threads are one SVG behind the cards, drawn from the same x and y. When there isn’t much room, CSS leaves the cards in a plain list.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} {codeExplanation} tags={['Svelte 5', 'Zero-deps', 'Native details', 'A11y']}>
	{#snippet demo()}
		<div class="demo">
			<section class="case" data-theme="dark">
				<h3>Who let the goose in?</h3>
				<p>Open a clue, then follow the thread.</p>
				<ExplainerCanvas cards={clues} seeAll label="Who let the goose in?">
					{#snippet cover(clue)}
						{#if clue.photo}<img src={asset(`/img/photos/${clue.photo}.webp`)} alt="" />{:else}<span class="nobody">?</span>{/if}
						{clue.title}
					{/snippet}
					{#snippet children(clue)}<p>{clue.words}</p>{/snippet}
				</ExplainerCanvas>
			</section>

			<section class="tea">
				<h3>Only words</h3>
				<p>Leave out the covers, and each card shows its title.</p>
				<ExplainerCanvas cards={tea} label="How to make tea">
					{#snippet children(step)}<p>{step.words}</p>{/snippet}
				</ExplainerCanvas>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>cards</code></td><td><code>Card[]</code></td><td>required</td><td>Each has an <code>id</code>, a <code>title</code>, and <code>x</code> and <code>y</code> in pixels. <code>links</code> holds the ids of the cards it leads to. Add anything else you need.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet&lt;[Card]&gt;</code></td><td>required</td><td>What’s inside an open card.</td></tr>
				<tr><td><code>cover</code></td><td><code>Snippet&lt;[Card]&gt;</code></td><td>the title</td><td>What a card shows before it’s opened. Don’t put links or buttons in it, as the whole cover is a button.</td></tr>
				<tr><td><code>seeAll</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Starts with the whole board in view. Opening a card goes in to full size.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Board'</code></td><td>What the board is about, for screen readers.</td></tr>
				<tr><td><code>--explainer-height</code></td><td>CSS</td><td><code>34rem</code></td><td>How tall the board is. A list is as tall as it needs to be.</td></tr>
				<tr><td><code>--explainer-board</code>, <code>-card</code>, <code>-text</code>, <code>-thread</code></td><td>CSS</td><td>paper, ink and gold</td><td>The colours. Set them on the board, or on anything around it.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo { display: grid; gap: 3.5rem; }
	section { min-width: 0; }
	h3 { margin: 0 0 0.35rem; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	p { margin: 0; }
	section > p { margin-bottom: 1rem; opacity: 0.8; }

	.case {
		--explainer-card: #fbf7ee;
		--explainer-text: #10151f;
		--explainer-thread: #d9b45b;
		--explainer-height: 42rem;
		padding: clamp(1rem, 4vw, 2rem);
		border-radius: var(--r-2);
		background: #10151f;
		color: #f4f1ea;
		font-family: Georgia, serif;
	}
	img, .nobody { display: block; width: 100%; height: 8.5rem; margin-bottom: 0.6rem; }
	img { object-fit: cover; }
	.nobody { display: grid; place-items: center; box-sizing: border-box; border: 1px dashed #a87b2d; color: #a87b2d; font-size: 4rem; font-weight: 400; }
	.tea { --explainer-height: 21rem; }
</style>
