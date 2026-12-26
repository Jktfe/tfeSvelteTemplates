<script lang="ts">
	import PerspectiveGrid from './PerspectiveGrid.svelte';
	let { paused = false }: { paused?: boolean } = $props();
</script>

<PerspectiveGrid {paused}><h2>Somewhere behind it</h2></PerspectiveGrid>
