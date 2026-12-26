<script lang="ts">
	import { page } from '$app/state';

	let { children } = $props();

	// Maps and Location are two tabs of one section. Each tab is its own page, so it keeps
	// its own address, its own notes and its own copy-and-paste snippet.
	const tabs = [
		{ href: '/maps', label: 'Maps' },
		{ href: '/maps/location', label: 'Location' }
	];
	const here = $derived(page.url.pathname.replace(/\/$/, '') || '/');
</script>

<div class="map-section-tabs">
	<nav aria-label="Maps and Location">
		{#each tabs as tab (tab.href)}
			<a href={tab.href} aria-current={here === tab.href ? 'page' : undefined}>{tab.label}</a>
		{/each}
	</nav>
</div>

{@render children()}

<style>
	.map-section-tabs {
		max-width: var(--container, 1320px);
		margin: 0 auto;
		padding: 16px 32px 0;
		box-sizing: border-box;
	}
	nav {
		display: inline-flex;
		gap: 6px;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 8px 20px;
		font-size: 14px;
		font-weight: 600;
		color: var(--fg-2);
		text-decoration: none;
		border: 1px solid transparent;
		border-radius: var(--r-1);
	}
	a:hover {
		color: var(--fg);
	}
	a[aria-current='page'] {
		color: var(--fg);
		background: var(--bg);
		border-color: var(--border);
	}
	a:focus-visible {
		outline: 2px solid var(--fg);
		outline-offset: 2px;
	}
	@media (max-width: 720px) {
		.map-section-tabs {
			padding: 12px 20px 0;
		}
	}
</style>
