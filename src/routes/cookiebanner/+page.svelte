<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import CookieBanner from '$lib/components/CookieBanner.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	
	const shell = catalogShellPropsForSlug('/cookiebanner')!;
	
	function clearConsent() {
		localStorage.removeItem('tfe-cookie-consent');
		location.reload();
	}
</script>

<ComponentPageShell {...shell.props}>
	{#snippet demo()}
		<div class="demo-layout">
			<button class="clear-btn" onclick={clearConsent}>Reset Consent state</button>
			<div class="demo-canvas">
				<CookieBanner />
			</div>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.demo-layout {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		padding: 2rem;
		min-height: 500px;
		background: #f1f5f9;
		border-radius: 1rem;
		align-items: center;
		justify-content: center;
	}
	.clear-btn {
		padding: 0.75rem 1.5rem;
		background: #0f172a;
		color: white;
		border: none;
		border-radius: 0.5rem;
		cursor: pointer;
		font-weight: 600;
	}
</style>
