<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import LiquidGlassCard from '$lib/components/LiquidGlassCard.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/liquidglasscard')!;
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="demo-canvas">
				<LiquidGlassCard class="my-card">
					<div class="card-inner">
						<div class="icon">✨</div>
						<h3>Refractive Liquid</h3>
						<p>Hover over this card to see the liquid displacement mapping follow your cursor dynamically.</p>
					</div>
				</LiquidGlassCard>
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
		min-height: 400px;
	}
	:global(.my-card) {
		width: 100%;
		max-width: 320px;
		height: 400px;
		background: rgba(255, 255, 255, 0.4);
		border: 1px solid rgba(255, 255, 255, 0.6);
	}
	.card-inner {
		padding: 2rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		height: 100%;
		text-align: center;
		justify-content: center;
		align-items: center;
	}
	.icon {
		font-size: 3rem;
	}
	h3 {
		margin: 0;
		font-size: 1.5rem;
		color: #0f172a;
	}
	p {
		margin: 0;
		color: #475569;
		line-height: 1.5;
	}
</style>
