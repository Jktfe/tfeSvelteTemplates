<script lang="ts">
	import '../app.css';
	import TfeFooter from '$lib/components/TfeFooter.svelte';
	import SiteHeader from './SiteHeader.svelte';
	import { page } from '$app/state';
	import { browser, dev } from '$app/environment';
	import { inject } from '@vercel/analytics';

	let { data, children } = $props();

	if (browser) {
		inject({ mode: dev ? 'development' : 'production' });
	}

	// Sandbox pages, such as /navbar/sandbox, are shown inside a demo and bring their own header.
	const isSandbox = $derived(page.url.pathname.endsWith('/sandbox'));
</script>

<div class={['app', isSandbox && 'app--sandbox']}>
	{#if !isSandbox}
		<SiteHeader isAuthConfigured={data.isAuthConfigured} authUser={data.authUser} />
	{/if}

	<main class="main">
		{@render children()}
	</main>

	{#if !isSandbox}
		<TfeFooter />
	{/if}
</div>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	/*
	 * NOTE: Use `overflow-x: clip` not `hidden` so we don't create a
	 * scroll container on body — that would break `position: sticky`
	 * on the Navbar.
	 */
	:global(html) {
		overflow-x: clip;
	}

	:global(body) {
		margin: 0;
		padding: 0;
		font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif);
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		background-color: var(--bg, #ffffff);
		color: var(--fg, #1a202c);
		line-height: 1.6;
		overflow-x: clip;
	}

	.app {
		--navbar-color: var(--accent);
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	.main {
		flex: 1;
		width: 100%;
		min-width: 0;
	}

	.main :global(pre),
	.main :global(table) {
		max-width: 100%;
	}

	.main :global(pre) {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	@media (max-width: 768px) {
		/* Docs and API tables already have a scrolling parent. Keep their native table layout. */
		.main :global(table:not(.docs-table-scroll > table, .cp-api table, [role='grid'])) {
			display: block;
			overflow-x: auto;
			-webkit-overflow-scrolling: touch;
		}
	}

	/* Body already pulls var(--bg)/var(--fg) — those tokens flip under prefers-color-scheme: dark. */
</style>
