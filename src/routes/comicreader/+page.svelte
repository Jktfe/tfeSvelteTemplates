<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import ComicReader from '$lib/components/ComicReader.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/comicreader')!;
	
	const panels = [
		{ id: 'panel-1', ariaLabel: 'The hero arrives.' },
		{ id: 'panel-2', ariaLabel: 'Looking around.' },
		{ id: 'panel-3', ariaLabel: 'The villain appears.' }
	];
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="demo-canvas">
				<ComicReader {panels} class="my-comic">
					<div class="comic-page">
						<div id="panel-1" class="panel">Panel 1</div>
						<div id="panel-2" class="panel">Panel 2</div>
						<div id="panel-3" class="panel">Panel 3</div>
					</div>
				</ComicReader>
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}
	.demo-canvas {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 3rem;
		background: #f1f5f9;
		border-radius: 1rem;
	}
	:global(.my-comic) {
		width: 100%;
		max-width: 600px;
		height: 400px;
		border: 4px solid #0f172a;
		background: white;
	}
	.comic-page {
		width: 1200px;
		height: 800px;
		background: #eee;
		position: relative;
	}
	.panel {
		position: absolute;
		background: white;
		border: 2px solid #0f172a;
		display: flex;
		justify-content: center;
		align-items: center;
		font-weight: bold;
		font-size: 2rem;
	}
	#panel-1 { top: 50px; left: 50px; width: 400px; height: 300px; }
	#panel-2 { top: 50px; left: 500px; width: 600px; height: 300px; }
	#panel-3 { top: 400px; left: 50px; width: 1050px; height: 300px; }
</style>
