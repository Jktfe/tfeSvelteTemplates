<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import InfiniteCardSlider from '$lib/components/InfiniteCardSlider.svelte';

	const shell = catalogShellPropsForSlug('/infinitecardslider')!;

	const postcards = [
		{ from: 'The house next door', photo: 'cottage', words: 'Dear Margaret, please don’t worry. I have left the garden of my own free will.' },
		{ from: 'Round the back', photo: 'door', words: 'I’ve been waiting at this door for two days. Nobody looks down.' },
		{ from: 'A field', photo: 'sheep', words: 'I’ve joined a flock. They’re mostly in it for the grass.' },
		{ from: 'A shed', photo: 'boots', words: 'Slept in the left one. The right one was taken.' },
		{ from: 'The library', photo: 'library', words: 'Asked for a book about gnomes. It was in fiction.' },
		{ from: 'The pond', photo: 'goose', words: 'We’ve had words.' },
		{ from: 'A bus stop', photo: 'umbrella', words: 'It’s raining. I’ve been holding this for a stranger since noon.' },
		{ from: 'Somebody’s kitchen', photo: 'kitchen', words: 'They think I’m a jug. I haven’t liked to say.' },
		{ from: 'The front gate', photo: 'key', words: 'I’m coming home. Please move the flamingo.' }
	];

	const songs = [
		{ title: 'Lukewarm Tea', artist: 'The Kettles', color: '#8c2f39' },
		{ title: 'Bin Day', artist: 'Recycled Hearts', color: '#2f6f5e' },
		{ title: 'Who Moved My Chair', artist: 'Dad and the Dads', color: '#3d5a80' },
		{ title: 'Left On Read', artist: 'Two Blue Ticks', color: '#10151f' },
		{ title: 'Drizzle (Extended Mix)', artist: 'DJ Umbrella', color: '#7a5a16' }
	];

	const hand = [
		{ drawing: 'M13 20h20v4c0 8-3 14-10 14s-10-6-10-14ZM33 22c7-2 8 8-1 10M13 26c-4 0-5-6-8-7M15 20c1-5 15-5 16 0M23 16v-3', name: 'The Teapot', rule: 'Pour for the player on your left. They may refuse.' },
		{ drawing: 'M12 14a6 6 0 1 1 11 4c-1 4 3 5 8 5 4 0 8-2 11-5 1 11-5 19-15 19-9 0-15-5-14-12 0-4 2-5 2-8l-9-1c1-2 4-3 6-2M17 13v.1M24 28c3 3 8 3 11 0', name: 'Reverse Duck', rule: 'Everything is now backwards, except the duck.' },
		{ drawing: 'M17 7h14v18c0 3 1 4 4 6l3 3c4 4-1 10-6 7L20 33c-2-2-3-4-3-7ZM17 13h14M20 33c1-4 5-6 10-5', name: 'Odd Sock', rule: 'Swap hands with anybody wearing sandals.' },
		{ drawing: 'M14 28a8 8 0 0 1 0-16 11 11 0 0 1 20 1 7.5 7.5 0 0 1 1 15ZM16 33l-2 6M24 33l-2 6M32 33l-2 6', name: 'Drizzle', rule: 'Miss a turn. Nobody knows whose.' },
		{ drawing: 'M6 27 32 11c6 2 10 8 10 16v11H6ZM6 27h36M15 33v.1M25 30a2 2 0 1 0 0 4 2 2 0 1 0 0-4M35 33v.1', name: 'Big Cheese', rule: 'Worth ten points, unless somebody has the Mouse.' },
		{ drawing: 'M8 34c0-10 8-16 17-16 9 0 14 7 14 16ZM14 23c-6-1-6-9 0-9 4 0 6 3 6 5M39 34c6 0 6-7 1-8M14 28v.1M8 34l-4-1M10 36H5', name: 'The Mouse', rule: 'See Big Cheese.' },
		{ drawing: 'M15 7v34M29 7v18M15 8h14M15 14h14M15 25h20v16M29 25v16', name: 'Musical Chair', rule: 'There’s only one. It hums.' },
		{ drawing: 'M12 35c4-3 3-9 4-14 1-6 4-9 8-9s7 3 8 9c1 5 0 11 4 14ZM24 12V8M20 35a4 4 0 0 0 8 0', name: 'Bing', rule: 'Say “bing”. If you forgot, say it louder.' },
		{ drawing: 'M7 20c8 10 26 10 34 0M12 26l-3 5M19 29l-2 6M29 29l2 6M36 26l3 5', name: 'Hush', rule: 'You’ve won. Don’t tell the others.' }
	];

	const codeExplanation =
		"Every card knows one number: how many places it is from the front. CSS turns that number into where the card sits, how big it is and how much it fades. To make the row endless, a card that goes off one end is simply given a new place at the other. The script changes one number when you drag or press, and CSS does the sliding.";
</script>

<svelte:head>
	<title>InfiniteCardSlider — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS transforms', 'Cards', 'Carousel']} {codeExplanation}>
	{#snippet demo()}
		<div class="csd">
			<section>
				<h3>Postcards from a missing gnome</h3>
				<InfiniteCardSlider items={postcards} label="Postcards">
					{#snippet children(card)}
						<article class="postcard">
							<img src={asset(`/img/photos/${card.photo}.webp`)} alt="" />
							<h4>{card.from}</h4>
							<p>{card.words}</p>
						</article>
					{/snippet}
				</InfiniteCardSlider>
			</section>

			<section>
				<h3>A game nobody has explained</h3>
				<InfiniteCardSlider items={hand} label="Your hand" fan>
					{#snippet children(card)}
						<article class="playing-card">
							<svg viewBox="0 0 48 48" aria-hidden="true"><path d={card.drawing} /></svg>
							<h4>{card.name}</h4>
							<p>{card.rule}</p>
						</article>
					{/snippet}
				</InfiniteCardSlider>
			</section>

			<section class="records">
				<h3>Records nobody asked for</h3>
				<InfiniteCardSlider items={songs} label="Records">
					{#snippet children(song)}
						<article class="record" style:background={song.color}>
							<span aria-hidden="true"></span>
							<h4>{song.title}</h4>
							<p>{song.artist}</p>
						</article>
					{/snippet}
				</InfiniteCardSlider>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>T[]</code></td><td>required</td><td>What's on the cards. Five or more look best.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet&lt;[T, number]&gt;</code></td><td>required</td><td>How to draw one card.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Cards'</code></td><td>What the cards are, for screen readers.</td></tr>
				<tr><td><code>fan</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Holds the cards like a hand of playing cards.</td></tr>
				<tr><td><code>--card-width</code></td><td>CSS</td><td><code>min(18rem, 72cqi)</code></td><td>How wide each card is. In a fan, it starts at <code>min(12rem, 50cqi)</code>. Set it on whatever the slider is inside.</td></tr>
				<tr><td><code>--card-tilt</code></td><td>CSS</td><td><code>2deg</code></td><td>How much the cards at the side lean. Use <code>0deg</code> to keep them straight. A fan ignores it.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.csd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3.5rem;
	}

	section {
		min-width: 0;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-align: center;
		text-transform: none;
	}

	h4,
	p {
		margin: 0;
	}

	article {
		font-family: Georgia, serif;
	}

	h4 {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.postcard {
		display: grid;
		grid-template-rows: auto auto 1fr;
		gap: 0.5rem;
		padding: 0.75rem 0.75rem 1.25rem;
		background: #fbf7ee;
		color: #10151f;
		box-shadow: 0 0.5rem 1.25rem rgb(0 0 0 / 0.25);
	}

	.postcard img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}

	.postcard h4 {
		margin-top: 0.25rem;
	}

	.playing-card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 0.5rem;
		min-height: 17rem;
		padding: 0.75rem;
		border: 1px solid #a87b2d;
		border-radius: 0.75rem;
		background: #fbf7ee;
		color: #10151f;
		box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.2);
	}

	.playing-card svg {
		width: 100%;
		padding: 0.75rem;
		box-sizing: border-box;
		border-block: 1px solid #a87b2d59;
		fill: none;
		stroke: currentColor;
		stroke-width: 1;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.records {
		--card-width: min(13rem, 60cqi);
	}

	.record {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.25rem;
		padding: 1rem;
		border-radius: 0.375rem;
		color: #f4f1ea;
		box-shadow: 0 0.5rem 1.25rem rgb(0 0 0 / 0.25);
	}

	.record span {
		aspect-ratio: 1;
		margin-bottom: 0.75rem;
		border-radius: 50%;
		background:
			radial-gradient(#10151f 3%, transparent 3.5%),
			radial-gradient(#d9b45b 22%, transparent 22.5%),
			repeating-radial-gradient(#18181b 0 2px, #3f3f46 3px 4px);
	}
</style>
