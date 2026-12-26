<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import Kanban, { type KanbanColumn } from '$lib/components/Kanban.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/kanban')!;

	let week = $state<KanbanColumn<{ id: string; title: string }>[]>([
		{
			id: 'to-burn',
			title: 'To burn',
			cards: [
				{ id: 'toast', title: 'Toast for forty' },
				{ id: 'candles', title: 'Granny’s birthday candles (all 900)' },
				{ id: 'bonfire', title: 'The village bonfire' },
				{ id: 'letters', title: 'Letters from the tax office' }
			]
		},
		{ id: 'burning', title: 'Burning', limit: 2, cards: [{ id: 'roof', title: 'A roof, by accident' }] },
		{ id: 'burnt', title: 'Burnt', cards: [{ id: 'porridge', title: 'Tuesday’s porridge' }] }
	]);
	let moves = $state(0);

	let packing = $state<KanbanColumn<{ id: string; photo: string; title: string; note: string }>[]>([
		{
			id: 'bed',
			title: 'On the bed',
			cards: [
				{ id: 'umbrella', photo: 'umbrella', title: 'Umbrella', note: 'just in case' },
				{ id: 'boots', photo: 'boots', title: 'Boots', note: 'for the beach, sadly' },
				{ id: 'cat', photo: 'cat', title: 'The cat', note: 'NOT coming' }
			]
		},
		{ id: 'suitcase', title: 'In the suitcase', cards: [] }
	]);

	const codeExplanation =
		'Every move goes through one function, whether it came from the menu, an arrow key or the mouse. It notes where all the cards are, changes the list, and then slides each card from its old place to its new one. The menu is an ordinary HTML details element, so it opens and closes by itself.';
</script>

<svelte:head>
	<title>Kanban — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Drag and drop', 'Keyboard', 'Touch', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="dragon">
				<h3>A dragon’s week</h3>
				<p>Drag a card, or press Move. The health and safety people say only two things can be burning at once.</p>
				<Kanban bind:columns={week} onChange={() => moves++} label="A dragon’s week">
					{#snippet card(item)}{item.title}{/snippet}
				</Kanban>
				<p>Moves so far: <code>{moves}</code></p>
			</section>

			<section class="packing">
				<h3>Packing for the seaside</h3>
				<p>A card can hold anything, such as a box to type in.</p>
				<Kanban bind:columns={packing} label="Packing">
					{#snippet card(item)}
						<label>
							<span class="thing">
								<img src={asset(`/img/photos/${item.photo}.webp`)} alt="" draggable="false" />
								{item.title}
							</span>
							<input type="text" bind:value={item.note} />
						</label>
					{/snippet}
				</Kanban>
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
					<td><code>columns</code></td>
					<td><code>KanbanColumn[]</code></td>
					<td>—</td>
					<td>Each <code>{'{ id, title, cards, limit? }'}</code>. Every card needs its own <code>id</code>. Use <code>bind:columns</code>.</td>
				</tr>
				<tr>
					<td><code>card</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>What goes on a card. It’s given the card and its column.</td>
				</tr>
				<tr>
					<td><code>onChange</code></td>
					<td><code>(columns) =&gt; void</code></td>
					<td>—</td>
					<td>Runs once after each move, with the new board.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Board'</code></td>
					<td>What the board is, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
		/* The board's own colours: paper by day, and ink by night. */
		--column: light-dark(#efe6d3, #10151f);
		--paper: light-dark(#fbf7ee, #1d2331);
		--line: light-dark(#d8cfbd, #4d4430);
	}
	h3 {
		margin: 0 0 0.25rem;
		font: 400 1.5rem/1.25 Georgia, serif;
	}
	p {
		margin: 0 0 0.75rem;
	}
	label {
		display: grid;
		gap: 0.375rem;
	}
	.thing {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.thing img {
		width: 3rem;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: 0.25rem;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		padding: 0.375rem 0.5rem;
		border: 1px solid currentColor;
		border-radius: 0.375rem;
		background: transparent;
		color: inherit;
		font: inherit;
	}
</style>
