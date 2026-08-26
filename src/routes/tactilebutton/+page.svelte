<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import TactileButton from '$lib/components/TactileButton.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/tactilebutton')!;
	
	let count = $state(0);
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="counter">
				Clicks: {count}
			</div>
			<div class="demo-canvas">
				<TactileButton onclick={() => count++} class="my-btn">
					Shockwave Click
				</TactileButton>
				<TactileButton onclick={() => count++} disabled class="my-btn">
					Disabled
				</TactileButton>
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		align-items: center;
	}
	.counter {
		font-size: 1.5rem;
		font-weight: bold;
		color: #0f172a;
	}
	.demo-canvas {
		display: flex;
		gap: 2rem;
		justify-content: center;
		align-items: center;
		padding: 3rem;
		background: #f1f5f9;
		border-radius: 1rem;
		width: 100%;
	}
	:global(.my-btn) {
		padding: 1rem 2rem;
		font-size: 1.2rem;
		font-weight: 600;
	}
</style>
