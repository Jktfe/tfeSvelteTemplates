<!--
  Sidebar — your app's menu, down the left-hand side.

  It folds to a narrow strip, with a small word under each icon. On a phone it
  is a menu button, and the same links slide in over the page.

  No dependencies beyond Svelte 5.
  Start with:
    <Sidebar title="Acme" links={[{ label: 'Home', href: '/' }]} activeHref="/" />
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** A link has an address. A group contains links. The never fields rule out having both. */
	type Link = { label: string; href: string; icon?: string | Snippet; links?: never };
	export type SidebarItem = Link | { label: string; links: Link[]; icon?: string | Snippet; href?: never };

	export interface SidebarProps {
		links: SidebarItem[];
		/** The page people are on, such as '/reports'. Its link is marked. */
		activeHref?: string;
		/** The heading, and the menu's name for screen readers. */
		title?: string;
		/** Folded down to a narrow strip. Use bind:collapsed to remember it. */
		collapsed?: boolean;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';

	let { links, activeHref = '', title = 'Menu', collapsed = $bindable(false) }: SidebarProps = $props();

	const id = $props.id();
	let menu: HTMLDialogElement;
	let foldButton: HTMLButtonElement;
	const entries = $derived(links.filter(item => !item.links || item.links.length));

	const isCurrent = (item: SidebarItem) => activeHref !== '' && item.href === activeHref;

	// A folded strip has no room for a group's links, so unfold at that group.
	async function unfoldAt(event: MouseEvent & { currentTarget: HTMLElement }) {
		if (!collapsed) return;
		event.preventDefault(); // Or the group would close again if it was open.
		const group = event.currentTarget.parentElement as HTMLDetailsElement;
		collapsed = false;
		group.open = true;
		await tick();
		group.scrollIntoView?.({ block: 'nearest' });
	}

	function openMenu(event: MouseEvent) {
		event.preventDefault(); // Or newer browsers would open it a second time.
		menu.showModal();
	}

	/** Closes the menu after a click on a link, or outside. The menu is on the left, so outside is to its right. */
	function onMenuClick(event: MouseEvent) {
		if (event.offsetX > menu.offsetWidth || (event.target as Element).closest('a')) menu.close();
	}

	// The page can change in other ways, such as the browser's Back button.
	let lastPage: string | undefined;
	$effect(() => {
		if (lastPage !== undefined && lastPage !== activeHref) menu.close();
		lastPage = activeHref;
	});

	// Turning a tablet can make the screen wide while the menu is open.
	const wide = new MediaQuery('min-width: 641px');
	$effect(() => {
		if (!wide.current || !menu.open) return;
		// The phone trigger disappears. Give its keyboard user the rail control.
		const inside = menu.contains(document.activeElement);
		menu.close();
		if (inside) foldButton.focus();
	});
</script>

{#snippet words({ label, icon }: SidebarItem)}
	<span class={['icon', { initial: !icon }]} aria-hidden="true">
		{#if typeof icon === 'function'}{@render icon()}{:else}{icon ?? label.charAt(0)}{/if}
	</span>
	<span class="label">{label}</span>
{/snippet}

{#snippet link(item: SidebarItem)}
	<a class="tfe-sidebar-row" href={item.href} aria-current={isCurrent(item) ? 'page' : undefined}>
		{@render words(item)}
	</a>
{/snippet}

<!-- The same list is used in the sidebar and in the phone menu. -->
{#snippet list(folded: boolean)}
	<ul>
		{#each entries as item, i (i)}
			<li>
				{#if item.links}
					<details open={item.links.some(isCurrent)}>
						<summary
							class={['tfe-sidebar-row', { 'has-current': item.links.some(isCurrent) }]}
							onclick={folded ? unfoldAt : undefined}
						>
							{@render words(item)}
							<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
						</summary>
						<ul>
							{#each item.links as child, j (j)}
								<li>{@render link(child)}</li>
							{/each}
						</ul>
					</details>
				{:else}
					{@render link(item)}
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<!-- On a phone: a menu button. "command" opens the menu before any JavaScript arrives, in newer browsers. -->
{#if entries.length}
	<button
		type="button"
		class="sidebar menu-button"
		aria-label="Open {title}"
		command="show-modal"
		commandfor={id}
		onclick={openMenu}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
	</button>
{/if}

<!-- A <dialog> keeps the keyboard inside, closes on Escape, and goes back to the button afterwards. -->
<dialog bind:this={menu} {id} class="sidebar phone-menu" aria-label={title} onclick={onMenuClick}>
	<div class="head">
		<span class="title">{title}</span>
		<button
			type="button"
			class="round"
			aria-label="Close {title}"
			command="close"
			commandfor={id}
			onclick={() => menu.close()}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
		</button>
	</div>
	<nav aria-label={title}>{@render list(false)}</nav>
</dialog>

<!-- Everywhere else: the sidebar itself. -->
<nav class={['sidebar rail', { collapsed }]} aria-label={title}>
	<div class="head">
		<span class="title">{title}</span>
		<button
			type="button"
			class="round"
			bind:this={foldButton}
			aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
			onclick={() => (collapsed = !collapsed)}
		>
			<svg class="fold" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
		</button>
	</div>
	{@render list(collapsed)}
</nav>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.sidebar {
		color-scheme: light dark;
		--sidebar-bg: var(--sb-bg, light-dark(#ffffff, #14161c));
		--sidebar-fg: var(--sb-fg, light-dark(#1f2430, #e7eaf0));
		--sidebar-line: var(--sb-border, light-dark(#e6e8ec, #2b303b));
		--sidebar-accent: var(--sb-accent, light-dark(#4f46e5, #818cf8));
		--sidebar-lit: color-mix(in srgb, var(--sidebar-fg) 7%, transparent);
		box-sizing: border-box;
		background: var(--sidebar-bg);
		color: var(--sidebar-fg);
	}
	:global([data-theme='light']) .sidebar {
		color-scheme: light;
	}
	:global([data-theme='dark']) .sidebar {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .sidebar {
		color-scheme: light;
	}

	/* As tall as the screen, or its box if that is shorter, and it stays put as the page scrolls. */
	.rail {
		--wide: min(15.5rem, 45vw);
		overflow: hidden;
		position: sticky;
		top: 0;
		display: flex;
		flex: none;
		flex-direction: column;
		width: var(--wide);
		height: 100dvh;
		max-height: 100%;
		border-right: 1px solid var(--sidebar-line);
	}
	/* Sizes are in rem, so the strip grows with the visitor's text size. */
	.rail.collapsed {
		width: 5.5rem;
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		padding: 0.5rem 0.6rem 0.5rem 1.25rem;
		border-bottom: 1px solid var(--sidebar-line);
	}
	.title {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.collapsed .head {
		justify-content: center;
		padding-inline: 0;
	}

	.rail > ul,
	.phone-menu nav {
		flex: 1;
		min-height: 0;
		overflow: hidden auto;
		overscroll-behavior: contain;
	}
	/* The list is full width from the start, so words don't squash while the strip slides open. */
	.rail:not(.collapsed) > ul {
		box-sizing: border-box;
		width: calc(var(--wide) - 1px);
	}
	ul {
		margin: 0;
		padding: 0.5rem;
		list-style: none;
	}
	details ul {
		padding: 0 0 0.25rem 2rem;
	}

	.tfe-sidebar-row,
	.round,
	.menu-button {
		min-width: 44px;
		min-height: 44px; /* Big enough for a thumb. */
		border-radius: 0.6rem;
		cursor: pointer;
	}
	.tfe-sidebar-row {
		position: relative;
		display: flex;
		box-sizing: border-box;
		align-items: center;
		gap: 0.6rem;
		padding: 0.4rem 0.75rem;
		color: inherit;
		font-size: 0.875rem;
		text-decoration: none;
		list-style: none;
	}
	/* Hides the little triangle older Safari adds to a group. */
	summary::-webkit-details-marker {
		display: none;
	}
	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		font-size: 1.05rem;
		line-height: 1;
	}
	.initial {
		border: 1px solid var(--sidebar-line);
		border-radius: 50%;
		font-size: 0.75rem;
		font-weight: 700;
	}
	.label {
		min-width: 0;
		overflow-wrap: anywhere;
		hyphens: auto;
	}

	.round,
	.menu-button {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
	}
	svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (hover: hover) {
		:is(.tfe-sidebar-row, .round, .menu-button):hover {
			background: var(--sidebar-lit);
		}
	}
	:is(.tfe-sidebar-row, .round, .menu-button):focus-visible {
		outline: 2px solid var(--sidebar-accent);
		outline-offset: -2px;
	}

	/* The current page, and the folded group that holds it. */
	.tfe-sidebar-row[aria-current],
	.collapsed .has-current {
		background: color-mix(in srgb, var(--sidebar-accent) 15%, transparent);
		box-shadow: inset 3px 0 var(--sidebar-accent);
		font-weight: 700;
	}

	.arrow {
		width: 1rem;
		margin-left: auto;
	}
	details[open] .arrow {
		rotate: 180deg;
	}

	/* Folded: the word goes under its icon, on two lines if it needs them. */
	.collapsed .tfe-sidebar-row {
		flex-direction: column;
		justify-content: center;
		gap: 0.2rem;
		padding-inline: 0.15rem;
		font-size: 0.6875rem;
		line-height: 1.25;
		text-align: center;
	}
	.collapsed .label {
		max-width: 100%;
	}
	.collapsed .title,
	.collapsed .arrow,
	.collapsed details ul {
		display: none;
	}
	.collapsed ul {
		padding-inline: 0.3rem;
	}
	.collapsed .fold {
		rotate: 180deg;
	}

	/* -- Phones -- */
	.menu-button {
		display: none;
		margin: 0.5rem;
		border: 1px solid var(--sidebar-line);
	}
	@media (max-width: 640px) {
		.rail {
			display: none;
		}
		.menu-button {
			display: grid;
		}
	}

	.phone-menu {
		inset: 0 auto 0 0;
		width: min(18.75rem, 85vw);
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		translate: -100% 0;
	}
	.phone-menu[open] {
		display: flex;
		flex-direction: column;
		translate: none;
	}
	.phone-menu::backdrop {
		background: rgb(0 0 0 / 0.45);
	}
	/* Hold the page still while the menu is open. */
	:global(html:has(.phone-menu[open])) {
		overflow: hidden;
	}

	/* "display" and "overlay" keep the menu on the screen until it has slid away. Older browsers just close it. */
	@media (prefers-reduced-motion: no-preference) {
		.rail {
			transition: width 0.22s ease-out;
		}
		.phone-menu {
			transition:
				translate 0.25s ease-out,
				display 0.25s allow-discrete,
				overlay 0.25s allow-discrete;
		}
		@starting-style {
			.phone-menu[open] {
				translate: -100% 0;
			}
		}
	}
</style>
