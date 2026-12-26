<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import ScrollShadows from '$lib/components/ScrollShadows.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	const shell = catalogShellPropsForSlug('/scrollshadows')!;
	import Switch from '$lib/components/Switch.svelte';
	import Slider from '$lib/components/Slider.svelte';
	
	let isHorizontal = $state(false);
	let direction = $derived(isHorizontal ? 'horizontal' as const : 'vertical' as const);
	let shadowSize = $state(40);
	
	let items = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'];
</script>

<ComponentPageShell
	{...shell.props}
	
	
>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="controls">
				<Switch bind:checked={isHorizontal} label="Horizontal Mode" />
				<div class="slider-wrapper">
					<Slider label="Shadow Size (px)" bind:value={shadowSize} min={10} max={100} />
				</div>
			</div>

			<div class="demo-canvas">
				<div class="card">
					<ScrollShadows direction={direction} shadowSize="{shadowSize}px" class="my-scroll-area">
						<div class="content-list {direction}">
							{#each items as item (item)}
								<div class="item">Item {item}</div>
							{/each}
						</div>
					</ScrollShadows>
				</div>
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
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		align-items: center;
		padding: 1rem;
		background: var(--surface-2);
		color: var(--fg-1);
		border-radius: 0.5rem;
	}
	.slider-wrapper {
		flex: 1 1 10rem;
		min-width: 0;
	}
	.demo-canvas {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: min(3rem, 5%);
		background: var(--surface-2);
		border-radius: 1rem;
	}
	.card {
		background: white;
		color: #1a202c;
		min-width: 0;
		border-radius: 1rem;
		box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
		padding: 1rem;
		/* Fixed size to force scrolling */
		width: min(100%, 300px);
		height: 300px;
		display: flex;
		flex-direction: column;
	}
	:global(.my-scroll-area) {
		flex: 1;
		border-radius: 0.5rem;
		border: 1px solid #e2e8f0;
	}
	.content-list {
		padding: 1rem;
		display: flex;
		gap: 1rem;
	}
	.content-list.vertical {
		flex-direction: column;
	}
	.item {
		padding: 1rem;
		background: #f8fafc;
		border: 1px solid #e2e8f0;
		border-radius: 0.5rem;
		text-align: center;
		font-weight: 500;
		min-width: 100px;
	}
</style>
