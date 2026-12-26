<!-- A card with a link on it, for FlipCard.test.ts. -->
<script lang="ts">
	import FlipCard from './FlipCard.svelte';

	let { flipped = false }: { flipped?: boolean } = $props();
</script>

<FlipCard bind:flipped>
	{#snippet front()}<p>Question <a href="#hint">Hint</a></p>{/snippet}
	{#snippet back()}<p>Answer</p>{/snippet}
</FlipCard>
<output>{flipped}</output>
