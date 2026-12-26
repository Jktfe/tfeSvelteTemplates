<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import CookieBanner from '$lib/components/CookieBanner.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/cookiebanner')!;
	
	// A new number throws the old banner away and mounts a fresh one.
	let visit = $state(0);

	function askAgain() {
		try {
			localStorage.removeItem('tfe-cookie-consent');
		} catch {
			// Storage is blocked, so there was nothing to forget.
		}
		visit++;
	}
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<!-- The stage keeps the fixed banner inside the pretend shop. -->
			<div class="demo-canvas">
				<p class="shop">The Biscuit Tin</p>
				<p class="tag">Baked this morning. The biscuits went first.</p>
				<div class="biscuits" aria-hidden="true">
					{#each ['food-pie', 'food-bread', 'food-tea'] as photo (photo)}
						<img src={asset(`/img/photos/${photo}.webp`)} alt="" />
					{/each}
				</div>
				{#key visit}
					<CookieBanner />
				{/key}
			</div>
			<button class="clear-btn" onclick={askAgain}>Ask me about cookies again</button>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		align-items: center;
	}
	.demo-canvas {
		position: relative;
		contain: layout paint;
		transform: translateZ(0);
		width: 100%;
		min-height: 40rem;
		padding: 2rem 1rem;
		box-sizing: border-box;
		border-radius: 1rem;
		background: #fbf7ee;
		color: #10151f;
	}
	.shop,
	.tag {
		text-align: center;
	}
	.shop {
		margin: 0;
		font: 400 2.25rem/1.15 Georgia, serif;
	}
	.tag {
		margin: 0.25rem 0 1.5rem;
	}
	.biscuits {
		display: flex;
		justify-content: center;
		gap: min(1rem, 2vw);
		max-width: 34rem;
		margin: 0 auto;
		padding-bottom: 0.5rem;
		border-bottom: 0.375rem solid #a87b2d;
	}
	.biscuits img {
		flex: 1;
		min-width: 0;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}
	.clear-btn {
		padding: 0.75rem 1.5rem;
		background: #10151f;
		color: #f4f1ea;
		border: 1px solid #a87b2d;
		border-radius: 0.5rem;
		cursor: pointer;
		font-weight: 600;
	}
</style>
