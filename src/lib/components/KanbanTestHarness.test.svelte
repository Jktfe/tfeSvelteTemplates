<!-- A board whose Bin empties itself, and which adds a card whenever something is finished. -->
<script lang="ts">
	import Kanban, { type KanbanColumn } from './Kanban.svelte';

	let columns = $state<KanbanColumn<{ id: string }>[]>([
		{ id: 'todo', title: 'To do', cards: [{ id: 'toast' }, { id: 'logs' }] },
		{ id: 'done', title: 'Done', cards: [] },
		{ id: 'bin', title: 'Bin', cards: [] }
	]);

	function tidyUp() {
		columns[2].cards = [];
		if (columns[1].cards.length === 1) columns[1].cards.push({ id: 'cake' });
	}
</script>

<Kanban bind:columns onChange={tidyUp}>
	{#snippet card(item)}{item.id}{/snippet}
</Kanban>
