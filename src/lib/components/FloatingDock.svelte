<!-- A row of bottom links with icons that grow on hover or keyboard focus.
     Start with <FloatingDock {items} activeHref="/" />. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	export interface FloatingDockItem {
		id: string | number;
		title: string;
		/** An emoji or a snippet containing your own decorative icon. */
		icon: string | Snippet;
		href: string;
	}
	export interface FloatingDockProps {
		/** Give each link a unique id and a short name. */
		items: FloatingDockItem[];
		/** The address to underline as the current page. */
		activeHref?: string;
		/** Icon scale, from 1 (still) to 2 (double). */
		magnification?: number;
		/** Extra classes for the navigation bar. */
		class?: string;
	}

	let { items, activeHref, magnification = 2, class: className = '' }: FloatingDockProps = $props();
</script>

{#if items?.length}
	<nav
		aria-label="Dock"
		class={['dock', className]}
		style:--dock-scale={Math.min(2, Math.max(1, magnification))}
	>
		{#each items as item (item.id)}
			<a
				class="dock-item"
				href={item.href}
				aria-label={item.title}
				aria-current={activeHref && activeHref === item.href ? 'page' : undefined}
			>
				<span class="dock-icon" aria-hidden="true">
					{#if typeof item.icon === 'string'}
						{item.icon}
					{:else}
						{@render item.icon()}
					{/if}
				</span>
				<span class="dock-name">{item.title}</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	.dock {
		color-scheme: light dark;
		position: fixed;
		z-index: 50;
		inset: auto 0 calc(0.5rem + env(safe-area-inset-bottom));
		margin: auto;
		box-sizing: border-box;
		width: fit-content;
		max-width: calc(100% - 1rem);
		display: flex;
		overflow-x: auto;
		scroll-padding: 0.375rem;
		padding: 0.375rem;
		border: 1px solid light-dark(#c6cbd5, #596171);
		border-radius: 1.25rem;
		color: light-dark(#172133, #f6f8ff);
		background: light-dark(#fff, #202636);
		box-shadow: 0 4px 20px #0002;
	}
	:global([data-theme='light']) .dock {
		color-scheme: light;
	}
	:global([data-theme='dark']) .dock {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .dock {
		color-scheme: light;
	}

	.dock-item {
		box-sizing: border-box;
		flex: none;
		display: grid;
		justify-items: center;
		align-content: end;
		gap: 0.25rem;
		min-width: max(44px, 3.25rem);
		min-height: 44px;
		padding: 0.375rem 0.25rem;
		border-radius: 0.875rem;
		color: inherit;
		background: inherit;
		font:
			600 0.8125rem/1.4 system-ui,
			sans-serif;
		text-decoration: none;
		white-space: nowrap;
	}
	.dock-item[aria-current] {
		background: light-dark(#d9eaff, #34476a);
	}
	.dock-item[aria-current] .dock-name {
		text-decoration: underline 2px;
		text-underline-offset: 0.15em;
	}
	.dock-item:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -2px;
	}
	.dock-icon {
		font-size: 1.5rem;
		line-height: 1.2;
		transform-origin: bottom;
		pointer-events: none;
	}
	/* Leave headroom for the icons. The links themselves never move. */
	@media (prefers-reduced-motion: no-preference) {
		.dock:has(:focus-visible) {
			padding-top: calc(0.375rem + (var(--dock-scale) - 1) * 1.4rem);
		}
		.dock-icon {
			transition: transform 160ms ease-out;
		}
		.dock-item:focus-visible .dock-icon {
			transform: scale(var(--dock-scale));
		}
		@media (hover: hover) and (pointer: fine) {
			.dock:hover {
				padding-top: calc(0.375rem + (var(--dock-scale) - 1) * 1.4rem);
			}
			.dock-item:has(+ a:hover) .dock-icon,
			.dock-item:hover + a .dock-icon {
				transform: scale(calc((1 + var(--dock-scale)) / 2));
			}
			.dock-item:hover .dock-icon {
				transform: scale(var(--dock-scale));
			}
		}
	}
</style>
