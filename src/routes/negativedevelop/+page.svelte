<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import NegativeDevelop from '$lib/components/NegativeDevelop.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/negativedevelop')!;
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="demo-canvas">
				<NegativeDevelop 
					src="https://images.unsplash.com/photo-1542038784456-1ea8e935640e?q=80&w=1000&auto=format&fit=crop" 
					alt="Photography darkroom"
					duration={5000}
					class="demo-image"
				/>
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
	:global(.demo-image) {
		max-width: 600px;
		width: 100%;
		border-radius: 0.5rem;
		box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
	}
</style>
