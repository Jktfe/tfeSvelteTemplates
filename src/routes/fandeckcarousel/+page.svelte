<script lang="ts">
	import FanDeckCarousel from '$lib/components/FanDeckCarousel.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/fandeckcarousel')!;

	// Each drawing is one line, on a square 100 across. The dots are drawn in gold.
	const fortunes = [
		{
			corner: 'I',
			title: 'The Kettle',
			text: 'Something will soon come to the boil.',
			line: 'M30 78h40l5-25a25 19 0 0 0-50 0zM27 58 13 46M42 34a8 5 0 0 1 16 0M33 40C33 8 67 8 67 40M22 84h56M10 38c-4-5 4-8 0-14M17 34c-4-5 4-8 0-14',
			dots: 'M50 25v0M50 66v0'
		},
		{
			corner: 'II',
			title: 'The Umbrella',
			text: 'You will be parted, on a train.',
			line: 'M12 52a38 38 0 0 1 76 0c-6-7-19-7-25 0-6-7-20-7-26 0-6-7-19-7-25 0ZM50 14V8M37 52C37 34 43 20 50 14c7 6 13 20 13 38M50 47v36a7 7 0 0 1-14 0',
			dots: 'M20 68v0M27 80v0M70 66v0M78 78v0M66 86v0'
		},
		{
			corner: 'III',
			title: 'The Sock',
			text: 'One will leave. The other will wait in the drawer for years.',
			line: 'M38 12h28v42c0 6-3 10-8 14L42 81c-8 6-20 4-23-4-2-6 1-11 6-14l13-9zM38 22h28M38 28h28M66 50c-9 0-13 6-11 14M20 72c7-1 12 4 12 12',
			dots: 'M78 24v0M84 36v0M78 48v0'
		},
		{
			corner: 'IV',
			title: 'The Parcel',
			text: 'A card will say you were out. You were in.',
			line: 'M14 36 50 20l36 16v38L50 90 14 74zM14 36l36 16 36-16M50 52v38M32 28l36 16v14l-8 3.500V47.500L24 31.500',
			dots: 'M50 8v0M36 12v0M64 12v0'
		},
		{
			corner: 'V',
			title: 'The Key',
			text: 'It is in the other coat.',
			line: 'M50 10a15 15 0 1 1 0 30 15 15 0 0 1 0-30ZM50 17a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM47 40v48h6V40M44 45h12M53 68h14v5h-5v5h5v6H53',
			dots: 'M22 25v0M78 25v0M30 8v0M70 8v0M30 42v0M70 42v0'
		},
		{
			corner: 'VI',
			title: 'The Biscuit',
			text: 'You will meet a full packet. It will not stay full.',
			line: 'M62 15A37 37 0 1 0 86 42c-6 3-11 0-11-6-7 1-12-3-10-9-6-1-7-7-3-12ZM60 22a30 30 0 1 0 19 25',
			dots: 'M36 38v0M54 40v0M30 56v0M48 58v0M66 58v0M40 74v0M58 74v0M84 22v0M76 12v0'
		},
		{
			corner: 'VII',
			title: 'The Moon',
			text: 'Go to bed.',
			line: 'M62 12a39 39 0 1 0 24 58A34 34 0 0 1 62 12ZM43 46c3 3 7 3 10 0M44 62c4 4 9 4 13 1M54 49l6 7-5 2',
			dots: 'M78 24v0M88 40v0M72 42v0M90 14v0'
		}
	];

	const codeExplanation =
		'Every card is in the same place, and turns round the same point, well below the hand. How far it turns depends on how many cards it is from the top. Swinging the hand changes one number, and CSS moves the cards.';
</script>

<svelte:head>
	<title>FanDeckCarousel — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS', 'Drag', 'Cards']} {codeExplanation}>
	{#snippet demo()}
		<div class="tent">
			<p>Madame Doris sees all, except Thursdays</p>
			<h3>Your week ahead</h3>
			<FanDeckCarousel cards={fortunes} index={3} label="Fortunes">
				{#snippet picture(card)}
					<svg viewBox="0 0 100 100" aria-hidden="true">
						<path d={card.line} />
						<path class="gold" d={card.dots} />
					</svg>
				{/snippet}
			</FanDeckCarousel>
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
					<td><code>&#123; title: string; text?: string; corner?: string &#125;[]</code></td>
					<td>Needed</td>
					<td>The cards. <code>corner</code> is what’s printed in the corners. Without it, that’s the card’s number.</td>
				</tr>
				<tr>
					<td><code>picture</code></td>
					<td><code>Snippet&lt;[card]&gt;</code></td>
					<td>None</td>
					<td>Draws a picture on each card, if you’d like one.</td>
				</tr>
				<tr>
					<td><code>index</code></td>
					<td><code>number</code></td>
					<td><code>0</code></td>
					<td>Which card is up, counting from 0. Use <code>bind:index</code> to read it, or to swing the hand yourself.</td>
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
	.tent {
		padding: 2.5rem 0 2rem;
		border-radius: 0.5rem;
		background: radial-gradient(circle at 50% 35%, #2a3450, #10151f 75%);
		color: #f4f1ea;
		font-family: Georgia, serif;
	}
	.tent > p,
	h3 {
		margin: 0 1rem;
		text-align: center;
	}
	.tent > p {
		color: #d9b45b;
		font-style: italic;
	}
	h3 {
		margin-top: 0.4rem;
		font-size: clamp(2.2rem, 7vw, 3.5rem);
		font-weight: 400;
		line-height: 1.1;
	}
	svg {
		display: block;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.gold {
		stroke: #a87b2d;
		stroke-width: 3;
	}
</style>
