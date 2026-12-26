<!-- Gives InfiniteCardSlider a card to draw, as a test can't write a snippet. -->
<script lang="ts">
	import InfiniteCardSlider from './InfiniteCardSlider.svelte';

	let { items, fan }: { items: string[]; fan?: boolean } = $props();
</script>

<InfiniteCardSlider {items} {fan} label="Words">
	{#snippet children(word, index)}<b>{index}: {word}</b>{/snippet}
</InfiniteCardSlider>
