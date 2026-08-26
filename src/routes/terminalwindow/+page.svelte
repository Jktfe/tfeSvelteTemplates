<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import TerminalWindow from '$lib/components/TerminalWindow.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/terminalwindow')!;
	
	let key = $state(0);
	
	const lines = [
		{ type: 'command', text: 'antcli rooms post cr_c4185d0f "Draft complete"' },
		{ type: 'output', text: '✓ posted' },
		{ type: 'llm', text: 'I have finished drafting the components and posted an update to the room!' },
		{ type: 'command', text: 'bun run test' },
		{ type: 'output', text: 'Tests 2 passed' }
	] as import('$lib/components/TerminalWindow.svelte').TerminalLine[];
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<button class="replay-btn" onclick={() => key++}>Replay Animation</button>
			<div class="demo-canvas">
				{#key key}
					<TerminalWindow title="bash" {lines} />
				{/key}
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.replay-btn {
		align-self: flex-start;
		padding: 0.5rem 1rem;
		background: #0f172a;
		color: white;
		border: none;
		border-radius: 0.25rem;
		cursor: pointer;
		font-weight: 600;
	}
	.demo-canvas {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 3rem;
		background: #f1f5f9;
		border-radius: 1rem;
		width: 100%;
	}
</style>
