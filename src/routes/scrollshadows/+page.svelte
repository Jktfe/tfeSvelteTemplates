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
					<!-- svelte-ignore a11y_label_has_associated_control -->
					<label>Shadow Size (px): {shadowSize}</label>
					<Slider bind:value={shadowSize} min={10} max={100} />
				</div>
			</div>

			<div class="demo-canvas">
				<div class="card">
					<ScrollShadows direction={direction} shadowSize="{shadowSize}px" class="my-scroll-area">
						<div class="content-list {direction}">
							{#each items as item}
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
		gap: 2rem;
		align-items: center;
		padding: 1rem;
		background: #f8fafc;
		border-radius: 0.5rem;
	}
	.slider-wrapper label {
		font-size: 0.875rem;
		font-weight: 500;
		display: block;
		margin-bottom: 0.5rem;
	}
	.demo-canvas {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 3rem;
		background: #f1f5f9;
		border-radius: 1rem;
	}
	.card {
		background: white;
		border-radius: 1rem;
		box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
		padding: 1rem;
		/* Fixed size to force scrolling */
		width: 300px;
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
