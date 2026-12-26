<script lang="ts">
	import MagicCard from '$lib/components/MagicCard.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/magiccard')!;

	const photographs = [
		{ file: 'duck', title: 'Duck, Looking Away', words: 'It heard what you said.' },
		{ file: 'food-pie', title: 'The Last Slice', words: 'Painted quickly.' },
		{ file: 'sheep', title: 'Horse, From Memory', words: 'The artist had never seen one.' },
		{ file: 'umbrella', title: 'Summer Holiday', words: 'We took this one with us.' },
		{ file: 'goose', title: 'Portrait of My Boss', words: 'They loved it.' },
		{ file: 'kettle', title: 'Watched Pot', words: 'Still not boiled.' }
	];

	const rooms = [
		{ name: 'Bed', price: '£40', words: 'A bed.', color: '#4f7cac' },
		{ name: 'Bed Plus', price: '£60', words: 'A bed, and a pillow.', color: '#b4783c' },
		{ name: 'Bed Deluxe', price: '£900', words: 'Someone asks how your day was.', color: '#3f8f6a' }
	];
	let booked = $state('');
</script>

<svelte:head>
	<title>MagicCard — TFE Svelte Templates</title>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Pointer', 'Light', 'Zero dependencies']}
	codeExplanation="Each card works out how far away the pointer is, and CSS draws a round light there. Cards next to each other each draw their own part of it, so it looks like one lamp."
>
	{#snippet demo()}
		<div class="mcd">
			<section class="museum" data-theme="dark">
				<h3>The museum is closed</h3>
				<p>Bring your lamp.</p>
				<div class="cards">
					{#each photographs as photograph (photograph.file)}
						<MagicCard color="#d9b45b">
							<div class="frame"><img src="/img/photos/{photograph.file}.webp" alt="" width="800" height="600" /></div>
							<h4>{photograph.title}</h4>
							<p>{photograph.words}</p>
						</MagicCard>
					{/each}
				</div>
			</section>

			<section>
				<h3>A place to stay</h3>
				<p>Each card has its own colour. The light follows the Tab key too.</p>
				<div class="cards">
					{#each rooms as room (room.name)}
						<MagicCard color={room.color}>
							<h4>{room.name}</h4>
							<p class="price">{room.price}</p>
							<p>{room.words}</p>
							<button type="button" onclick={() => (booked = room.name)}>Book {room.name}</button>
						</MagicCard>
					{/each}
				</div>
				<p role="status">{booked && `${booked} is yours. Breakfast is a rumour.`}</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>What goes in the card.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#f97316'</code></td>
					<td>The colour of the light.</td>
				</tr>
				<tr>
					<td><code>size</code></td>
					<td><code>number</code></td>
					<td><code>320</code></td>
					<td>How far the light reaches, in pixels.</td>
				</tr>
				<tr>
					<td><code>…rest</code></td>
					<td><code>HTMLAttributes</code></td>
					<td>—</td>
					<td>Anything else you'd put on a <code>&lt;div&gt;</code>, such as <code>class</code> or <code>id</code>.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.mcd {
		display: grid;
		gap: 2.5rem;
	}

	h3 {
		margin: 0;
		font-size: 1.4rem;
	}

	h4,
	p {
		margin: 0.25rem 0;
	}

	h4 {
		font-size: 1.1rem;
		font-weight: 700;
	}

	.museum {
		padding: min(1.5rem, 4vw);
		border-radius: 0.75rem;
		background: #0c0a09;
		color: #fafaf9;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.frame {
		position: relative;
		margin-bottom: 0.75rem;
		--x: inherit;
		--y: inherit;
	}

	.frame img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}

	/* The dark over each photograph, with a hole where the lamp is. The card knows where that is,
	   measured from its own corner, so take off its border and padding. */
	@media (hover: hover) {
		.frame::after {
			--x: inherit;
			--y: inherit;
			content: '';
			position: absolute;
			inset: 0;
			background: radial-gradient(
				circle 340px at calc(var(--x, 80%) - 2px - min(1.5rem, 6vw)) calc(var(--y, 0%) - 2px - min(1.5rem, 6vw)),
				transparent 10%,
				rgb(12 10 9 / 0.78)
			);
			pointer-events: none;
		}
	}

	.price {
		font-size: 2rem;
		font-weight: 700;
	}

	button {
		margin-top: 1rem;
		padding: 0.6rem 1rem;
		border: 1px solid;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid;
		outline-offset: 2px;
	}
</style>
