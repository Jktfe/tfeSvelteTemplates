<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import MasonryGrid from '$lib/components/MasonryGrid.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/masonrygrid')!;
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<MasonryGrid columns={4} gap="1rem">
				<div class="masonry-item" style="height: 150px; background: #3b82f6;">Item 1</div>
				<div class="masonry-item" style="height: 250px; background: #ef4444;">Item 2</div>
				<div class="masonry-item" style="height: 100px; background: #10b981;">Item 3</div>
				<div class="masonry-item" style="height: 300px; background: #f59e0b;">Item 4</div>
				<div class="masonry-item" style="height: 200px; background: #8b5cf6;">Item 5</div>
				<div class="masonry-item" style="height: 180px; background: #ec4899;">Item 6</div>
				<div class="masonry-item" style="height: 220px; background: #6366f1;">Item 7</div>
				<div class="masonry-item" style="height: 140px; background: #14b8a6;">Item 8</div>
			</MasonryGrid>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		padding: 2rem;
		background: #f8fafc;
		border-radius: 1rem;
		width: 100%;
	}
	.masonry-item {
		border-radius: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		color: white;
		font-weight: 600;
		font-size: 1.2rem;
	}
</style>
