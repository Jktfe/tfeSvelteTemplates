<script lang="ts">
	import CardStackMotionFlip from '$lib/components/CardStackMotionFlip.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/cardstackmotionflip')!;

	const places = [
		{
			title: 'The mountain',
			content: 'Two stars. Very tall. Could they not have put it lower down?',
			image: '/img/cardstack/mountain-vista.webp'
		},
		{
			title: 'The beach',
			content: 'Three stars. The sea kept leaving, and then coming back.',
			image: '/img/cardstack/ocean-waves.webp'
		},
		{
			title: 'The forest',
			content: 'One star. Couldn’t see it for the trees.',
			image: '/img/cardstack/forest-path.webp'
		},
		{
			title: 'The desert',
			content: 'Two stars. Asked for a table by the window. No window. No table.',
			image: '/img/cardstack/desert-dunes.webp'
		},
		{
			title: 'The city',
			content: 'Four stars. They’d left the moon on for us.',
			image: '/img/cardstack/city-lights.webp'
		},
		{
			title: 'The northern lights',
			content: 'One star. Asked reception to turn them off. They said they couldn’t.',
			image: '/img/cardstack/northern-lights.webp'
		}
	];

	const codeExplanation =
		'All the cards share one space, and CSS makes each one further back a little lower and smaller. The script only counts how many times the deck has moved on. When a card leaves, the browser’s own animate() takes it out to the side and back in underneath.';
</script>

<svelte:head>
	<title>CardStackMotionFlip — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} {codeExplanation} tags={['Svelte 5', 'Swipe', 'Drag', 'Pictures']}>
	{#snippet demo()}
		<div class="reviews">
			<h3>Honest holiday reviews</h3>
			<CardStackMotionFlip cards={places} label="Honest holiday reviews" />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>cards</code></td>
					<td><code>DeckCard[]</code></td>
					<td>Needed</td>
					<td>
						The cards, top one first, as <code>{'{ title, content, image }'}</code>. Only the title is needed.
					</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Cards'</code></td>
					<td>What the cards are, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.reviews {
		padding: 2rem 1rem;
		border-radius: 1rem;
		background: var(--surface-2);
		color: var(--fg-1);
	}
	h3 {
		margin: 0;
		font-family: Georgia, serif;
		font-size: clamp(1.75rem, 6vw, 2.5rem);
		font-weight: 400;
		line-height: 1.15;
		text-align: center;
	}
</style>
