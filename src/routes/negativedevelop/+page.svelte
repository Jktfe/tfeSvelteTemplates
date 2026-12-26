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
					src="/img/photos/cottage.webp"
					alt="A thatched cottage in autumn"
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
		background: light-dark(#f4ecd8, #10151f);
		border-radius: 1rem;
	}
	:global(.demo-image) {
		max-width: 600px;
		width: 100%;
		border-radius: 0.5rem;
		box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
	}
</style>
