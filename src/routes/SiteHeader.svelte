<!--
  SiteHeader — the bar at the top of this website.

  It's Navbar, with our own search, theme button, GitHub link and account inside it.
  To do the same on your site, put your own buttons between <Navbar> and </Navbar>.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { authClient } from '$lib/auth-client';
	import { componentCategories, componentCount, menuLinks } from '$lib/componentCatalog';
	import AuthStatus from '$lib/components/AuthStatus.svelte';
	import CommandK from '$lib/components/CommandK.svelte';
	import KbdShortcut from '$lib/components/KbdShortcut.svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import type { AuthUser } from '$lib/types';

	interface Props {
		isAuthConfigured: boolean;
		authUser: AuthUser | null;
	}
	let { isAuthConfigured, authUser }: Props = $props();

	let searching = $state(false);
	let theme = $state<'light' | 'dark'>('light');

	const otherTheme = $derived(theme === 'dark' ? 'light' : 'dark');
	const userName = $derived(authUser?.name || authUser?.email || 'Signed in');
	/** '/maps/new' is still part of '/maps'. */
	const current = $derived('/' + page.url.pathname.split('/')[1]);
	const isAuthPage = $derived(['/auth', '/dashboard', '/profile'].includes(current));

	const searchLabel = `Search ${componentCount} components`;
	const searchItems = $derived([
		{ group: 'Quick actions', label: 'Home — Start here', href: '/', keywords: 'landing index top' },
		{ group: 'Quick actions', label: 'Jump to Showstoppers', href: '/#showstoppers', keywords: 'featured best showcase wow' },
		{ group: 'Quick actions', label: `Switch to ${otherTheme} theme`, action: switchTheme, keywords: 'dark light appearance mode' },
		...componentCategories.flatMap((category) =>
			category.components.map((item) => ({
				group: category.name,
				label: item.name,
				description: item.description,
				href: item.href,
				keywords: `${category.name} ${item.dependencies.join(' ')}`
			}))
		)
	]);

	onMount(() => {
		let saved: string | null = null;
		try {
			saved = localStorage.getItem('tfe-theme');
		} catch {
			// Some browsers don't let us remember things in private windows.
		}
		if (saved === 'light' || saved === 'dark') {
			theme = saved;
			document.documentElement.dataset.theme = saved;
		} else {
			theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
		}
	});

	function switchTheme() {
		theme = otherTheme;
		document.documentElement.dataset.theme = theme;
		try {
			localStorage.setItem('tfe-theme', theme);
		} catch {
			// The theme still changes. It just won't be remembered.
		}
	}

	async function signOut() {
		await authClient.signOut();
		await invalidateAll();
		await goto('/auth/sign-in');
	}
</script>

<Navbar name="TFE / Templates" links={menuLinks} {current}>
	{#snippet logo()}<img src="/tfe/tfe-logo-{theme === 'dark' ? 'white' : 'blue'}.svg" alt="" width="28" height="28" />{/snippet}

	<button class="tool search" type="button" aria-label={searchLabel} title={searchLabel} onclick={() => (searching = true)}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
		<span class="wide">Search… <KbdShortcut keys="Cmd K" /></span>
	</button>

	<button class="tool" type="button" aria-label="Switch to {otherTheme} theme" title="Switch to {otherTheme} theme" onclick={switchTheme}>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{#if theme === 'dark'}
				<circle cx="12" cy="12" r="4" />
				<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
			{:else}
				<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
			{/if}
		</svg>
	</button>

	<a class="tool wide" href="https://github.com/Jktfe/tfeSvelteTemplates" target="_blank" rel="noopener noreferrer">GitHub</a>

	{#if authUser}
		<a class="tool" href="/profile" aria-label="View profile for {userName}">
			{#if authUser.image}
				<img class="face" src={authUser.image} alt="" />
			{:else}
				<span class="face">{userName[0]}</span>
			{/if}
		</a>
		<!-- Phones don't have room for this one. It's on the profile page too. -->
		<button class="tool wide" type="button" onclick={signOut}>Sign out</button>
	{:else if isAuthConfigured}
		<a class="tool" href="/auth/sign-in">Sign in</a>
	{:else if isAuthPage}
		<AuthStatus isConfigured={false} />
	{/if}
</Navbar>

<CommandK bind:open={searching} items={searchItems} label={searchLabel} />

<style>
	.tool {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 44px;
		min-height: 44px;
		padding: 0 0.5rem;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.875rem;
		text-decoration: none;
		cursor: pointer;
	}
	@media (hover: hover) {
		.tool:hover {
			background: color-mix(in srgb, var(--accent) 12%, transparent);
		}
	}
	.tool:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.search {
		border: 1px solid var(--border);
	}
	svg {
		width: 1.1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.face {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		background: var(--fg);
		color: var(--bg);
		font-weight: 700;
		object-fit: cover;
	}
	@media (width >= 40em) {
		/* Wide enough for Ctrl + K, so the button stays still when a Mac turns out to need ⌘ K. */
		.search .wide {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
			min-width: 9rem;
		}
	}
	@media (width < 40em) {
		.wide {
			display: none;
		}
	}
</style>
