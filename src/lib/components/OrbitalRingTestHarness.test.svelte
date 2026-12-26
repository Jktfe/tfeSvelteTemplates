<!-- A ring of words for the tests to look at. -->
<script lang="ts">
	import OrbitalRing from './OrbitalRing.svelte';

	let { items = ['one', 'two', 'three', 'four'], seconds, reverse }: { items?: string[]; seconds?: number; reverse?: boolean } = $props();
</script>

<OrbitalRing {items} {seconds} {reverse} label="Words">
	{#snippet item(word)}<span>{word}</span>{/snippet}
	{#snippet center()}<b>middle</b>{/snippet}
</OrbitalRing>
