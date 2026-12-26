<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import TactileButton from '$lib/components/TactileButton.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/tactilebutton')!;
	
	let claps = $state(0);
	let presses = $state(0);

	const replies = [
		'You pressed it. It did say not to.',
		'You pressed it again. Bold.',
		'You pressed it three times. The biscuits have been told.',
		'You pressed it so often that it has given up arguing.'
	];
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<div class="demo-canvas">
				<TactileButton onclick={() => presses++} class="my-btn danger">Do not press</TactileButton>
				<p role="status">{presses ? replies[Math.min(presses, replies.length) - 1] : 'Nothing has happened. Yet.'}</p>
				<div class="row">
					<TactileButton onclick={() => claps++} class="my-btn">Shockwave Click</TactileButton>
					<TactileButton disabled class="my-btn">Disabled</TactileButton>
				</div>
				<p>Clicks: {claps}</p>
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		justify-content: center;
	}
	.demo-canvas {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		align-items: center;
		padding: 2rem 0.5rem;
		text-align: center;
		background: #f1f5f9;
		color: #0f172a;
		border-radius: 1rem;
		width: 100%;
	}
	.demo-canvas p {
		margin: 0;
		font-weight: 600;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem;
		justify-content: center;
		margin-top: 1rem;
	}
	:global(.my-btn) {
		max-width: 100%;
		font-size: 1.2rem;
		font-weight: 600;
	}
	:global(.danger button) {
		background: #7f1d1d;
	}
	:global(.danger .btn-front) {
		background: #b91c1c;
	}
</style>
