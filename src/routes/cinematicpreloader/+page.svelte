<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import CinematicPreloader from '$lib/components/CinematicPreloader.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/cinematicpreloader')!;
	let key = $state(0);
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<button class="replay-btn" onclick={() => key++}>Replay Animation</button>
			<div class="demo-canvas">
				{#key key}
					<div class="preloader-container">
						<CinematicPreloader duration={3000} color="#0f172a">
							<div class="developed-content">
								<h2>Welcome to the Premiere</h2>
								<p>The content has fully loaded.</p>
							</div>
						</CinematicPreloader>
					</div>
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
		padding: 0;
		background: #f1f5f9;
		border-radius: 1rem;
		overflow: hidden;
	}
	.preloader-container {
		width: 100%;
		height: 400px;
		position: relative;
		overflow: hidden;
		border-radius: 1rem;
	}
	.developed-content {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		background: white;
		color: #0f172a;
	}
	.developed-content h2 {
		margin: 0 0 0.5rem 0;
		font-size: 2rem;
	}
	.developed-content p {
		margin: 0;
		color: #475569;
	}
</style>
