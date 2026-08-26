<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import AgenticStepper from '$lib/components/AgenticStepper.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/agenticstepper')!;
	
	let steps = $state<import('$lib/components/AgenticStepper.svelte').AgentStep[]>([
		{ id: '1', label: 'Extract', status: 'done', x: 20, y: 50 },
		{ id: '2', label: 'Transform', status: 'processing', x: 50, y: 30 },
		{ id: '3', label: 'Verify', status: 'waiting', x: 50, y: 70 },
		{ id: '4', label: 'Load', status: 'waiting', x: 80, y: 50 }
	]);
	
	let paths = $state<import('$lib/components/AgenticStepper.svelte').AgentPath[]>([
		{ from: '1', to: '2', active: true },
		{ from: '1', to: '3', active: false },
		{ from: '2', to: '4', active: false },
		{ from: '3', to: '4', active: false }
	]);
	
	function togglePath() {
		steps = [
			{ id: '1', label: 'Extract', status: 'done', x: 20, y: 50 },
			{ id: '2', label: 'Transform', status: 'done', x: 50, y: 30 },
			{ id: '3', label: 'Verify', status: 'skipped', x: 50, y: 70 },
			{ id: '4', label: 'Load', status: 'processing', x: 80, y: 50 }
		];
		paths = [
			{ from: '1', to: '2', active: false },
			{ from: '1', to: '3', active: false },
			{ from: '2', to: '4', active: true },
			{ from: '3', to: '4', active: false }
		];
	}
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<button class="action-btn" onclick={togglePath}>Simulate Agent Progress</button>
			<div class="demo-canvas">
				<AgenticStepper {steps} {paths} class="my-stepper" />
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
	.action-btn {
		align-self: flex-start;
		padding: 0.75rem 1.5rem;
		background: #0f172a;
		color: white;
		border: none;
		border-radius: 0.5rem;
		font-weight: 600;
		cursor: pointer;
	}
	.demo-canvas {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 3rem;
		background: #0f172a; /* Dark background to match TFE styling */
		border-radius: 1rem;
		min-height: 400px;
	}
	:global(.my-stepper) {
		width: 100%;
		height: 300px;
	}
</style>
