<!--
  Navbar — the bar at the top of a site, with a menu.

  Your links sit in the bar when there's room for them. When there isn't, they
  move into a menu that slides in from the side. Groups of links are always in
  the menu.

  No dependencies beyond Svelte 5.
  Start with:
    <Navbar name="My site" links={[{ label: 'About', href: '/about' }]} current="/about" />
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** A link has an address. A group contains links. The never fields rule out having both. */
	type Link = { label: string; href: string; icon?: string | Snippet; links?: never };
	export type NavItem = Link | { label: string; links: Link[]; icon?: string | Snippet; href?: never };

	export interface NavbarProps {
		links: NavItem[];
		/** The page people are on, such as '/about'. Its link is marked. */
		current?: string;
		/** The name of your site. It links to your home page. */
		name: string;
		/** A picture to go before the name. */
		logo?: Snippet;
		/** Where your home page is. */
		home?: string;
		/** Anything else for the bar, such as a search button. */
		children?: Snippet;
	}
</script>

<script lang="ts">
	let { links, current = '', name, logo, home = '/', children }: NavbarProps = $props();

	const id = $props.id();
	let menu: HTMLDialogElement;
	let main = $state<HTMLElement>();

	/** How wide the space for links is, and how wide the links are. Svelte keeps both up to date. */
	let space = $state(0);
	let needed = $state(0);

	const entries = $derived(links.filter(item => !item.links || item.links.length));
	const pages = $derived(entries.filter((item) => !item.links));
	const fits = $derived(space > 0 && needed <= space);
	const hasGroups = $derived(pages.length < entries.length);

	const needsMenu = $derived(hasGroups || (pages.length > 0 && !fits));

	// When the button disappears, there is nowhere for Escape to return focus.
	$effect(() => {
		if (needsMenu || !menu.open) return;
		const inside = menu.contains(document.activeElement);
		menu.close();
		if (inside) main?.querySelector('a')?.focus();
	});

	function openMenu(event: MouseEvent) {
		event.preventDefault(); // Or newer browsers would open it a second time.
		menu.showModal();
	}

	/** Closes the menu after a click on a link, or outside. The menu is on the right, so outside is to its left. */
	function onMenuClick(event: MouseEvent) {
		if (event.offsetX < 0 || (event.target as Element).closest('a')) menu.close();
	}

	// The page can change in other ways, such as the browser's Back button.
	let lastPage: string | undefined;
	$effect(() => {
		if (lastPage !== undefined && lastPage !== current) menu.close();
		lastPage = current;
	});
</script>

{#snippet link({ label, href }: NavItem)}
	<a {href} aria-current={current !== '' && href === current ? 'page' : undefined}>{label}</a>
{/snippet}

{#snippet homeLink()}
	<a class="home" href={home}>{@render logo?.()}<span>{name}</span></a>
{/snippet}

<header class="navbar">
	<div class="start">
		{@render homeLink()}
		{#if pages.length}
			<!-- The links are always here, so that we can measure them. -->
			<nav class={{ 'no-room': !fits }} aria-label="Main" bind:this={main} bind:clientWidth={space}>
				<ul bind:offsetWidth={needed}>
					{#each pages as page, i (i)}
						<li>{@render link(page)}</li>
					{/each}
				</ul>
			</nav>
		{/if}
	</div>

	<div class="end">
		{@render children?.()}
		{#if needsMenu}
			<!-- "command" opens the menu before any JavaScript arrives, in newer browsers. -->
			<button type="button" aria-label="Menu" command="show-modal" commandfor={id} onclick={openMenu}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
			</button>
		{/if}
	</div>

	<!-- A <dialog> keeps the keyboard inside, closes on Escape, and goes back to the button afterwards. -->
	<dialog bind:this={menu} {id} class="navbar-menu" aria-label="Menu" onclick={onMenuClick}>
		<div class="top">
			{@render homeLink()}
			<button type="button" aria-label="Close menu" command="close" commandfor={id} onclick={() => menu.close()}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
			</button>
		</div>
		<nav aria-label="All pages">
			<ul>
				{#each entries as item, i (i)}
					<li>
						{#if item.links}
							<!-- Sharing a name means that opening one group closes the others. -->
							<details name={id} open={item.links.some(({ href }) => current !== '' && href === current)}>
								<summary>{item.label}</summary>
								<ul>
									{#each item.links as page, j (j)}
										<li>{@render link(page)}</li>
									{/each}
								</ul>
							</details>
						{:else}
							{@render link(item)}
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
	</dialog>
</header>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.navbar {
		color-scheme: light dark;
		--main: var(--navbar-color, light-dark(#175dcc, #80b8ff));
		--paper: light-dark(white, #18191c);
		--line: light-dark(#d9dce1, #3a3e43);
		position: sticky;
		top: 0;
		z-index: 1000;
		box-sizing: border-box;
		width: 100%;
		display: flex;
		flex-wrap: wrap; /* With very large text, the buttons get a row of their own. */
		align-items: center;
		gap: 0 1rem;
		/* Fills the screen, but keeps what's inside to the middle 80rem. */
		padding: 0.35rem max(1rem, (100% - 80rem) / 2);
		border-bottom: 1px solid var(--line);
		background: var(--paper);
		color: light-dark(#111827, #f6f5f1);
	}
	:global([data-theme='light']) .navbar {
		color-scheme: light;
	}
	:global([data-theme='dark']) .navbar {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .navbar {
		color-scheme: light;
	}

	.start {
		flex: 1 1 7em;
		display: flex;
		align-items: center;
		gap: 1rem;
		min-width: 0;
	}
	.end {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
	}

	/* One row high. Links that don't fit wrap onto a second row, where nobody can see them.
	   That way they're right from the start, before Svelte has measured anything. */
	.start nav {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		height: max(44px, 2.1rem);
		min-width: 0;
		overflow: hidden;
	}
	.start nav::before {
		content: '';
		height: 100%; /* Holds the first row open when the links aren't on it. */
	}
	.no-room {
		visibility: hidden; /* So the keyboard and screen readers skip them too. */
	}
	.start ul {
		flex: none;
		display: flex;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	a,
	summary,
	button {
		min-height: 44px; /* Big enough for a thumb. */
		border-radius: 0.5rem;
		color: inherit;
	}
	a {
		display: flex;
		align-items: center;
		padding: 0.25rem 0.75rem;
		text-decoration: none;
	}
	a[aria-current] {
		color: var(--main);
		font-weight: 700;
		border-radius: 0;
		box-shadow: inset 0 -3px var(--main);
	}
	.home {
		gap: 0.6rem;
		min-width: 0;
		padding-inline: 0;
		font-weight: 700;
	}
	.home span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	button {
		display: grid;
		place-items: center;
		min-width: 44px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	svg {
		width: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	@media (hover: hover) {
		:is(a, summary, button):hover {
			background: color-mix(in srgb, var(--main) 12%, transparent);
		}
	}
	:is(a, summary, button):focus-visible {
		outline: 2px solid var(--main);
		outline-offset: -2px;
	}
	.home:focus-visible {
		outline-offset: 2px;
	}

	.navbar-menu {
		box-sizing: border-box;
		inset: 0 0 0 auto;
		width: min(22rem, 90vw);
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: auto;
		overscroll-behavior: contain;
		background: var(--paper);
		color: inherit;
		translate: 100% 0;
	}
	.navbar-menu[open] {
		translate: none;
	}
	.navbar-menu::backdrop {
		background: rgb(0 0 0 / 0.45);
	}
	/* Hold the page still while the menu is open. */
	:global(html:has(.navbar-menu[open])) {
		overflow: hidden;
	}

	.top {
		position: sticky;
		top: 0;
		display: flex;
		justify-content: space-between;
		padding: 0.35rem 1rem;
		border-bottom: 1px solid var(--line);
		background: var(--paper);
	}
	.navbar-menu nav {
		padding: 0.75rem;
	}
	.navbar-menu a[aria-current] {
		box-shadow: inset 3px 0 var(--main);
	}
	summary {
		align-content: center;
		padding: 0.25rem 0.75rem;
		font-weight: 700;
		cursor: pointer;
	}
	details ul {
		padding: 0 0 0.5rem 1.25rem;
	}

	/* "display" and "overlay" keep the menu on the screen until it has slid away. Older browsers just close it. */
	@media (prefers-reduced-motion: no-preference) {
		.navbar-menu {
			transition: translate 0.25s ease-out, display 0.25s allow-discrete, overlay 0.25s allow-discrete;
		}
		@starting-style {
			.navbar-menu[open] {
				translate: 100% 0;
			}
		}
	}
</style>
