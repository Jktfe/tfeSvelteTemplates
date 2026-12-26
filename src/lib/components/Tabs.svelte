<!--
  Tabs — for choosing what to read: a row of names, and pressing one swaps what's below.
  The line underneath slides across to it.

  Every panel stays on the page, so nothing people have typed is lost. In newer browsers,
  searching the page (Ctrl+F) looks inside the ones you can't see, and opens the right one.

  To ask a question instead, use SegmentedControl.

  It takes the colour of the words around it. To change the line, set --tabs-colour.

  No dependencies beyond Svelte 5. Start with the example in the catalogue.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface Tab {
		/** A name for your code to use. Each one must be different. */
		id: string;
		/** What people read. */
		label: string;
	}

	export interface TabsProps {
		tabs: Tab[];
		/** What goes below. It's given the id of the tab it's for. */
		panel: Snippet<[string]>;
		/** The id of the tab that's showing. Use bind:active. */
		active?: string;
		/** Puts the names down the side instead of along the top. */
		vertical?: boolean;
		/** What the tabs are about. Screen readers say this. */
		label?: string;
	}
</script>

<script lang="ts">
	import { flushSync } from 'svelte';

	let { tabs, panel, active = $bindable(''), vertical = false, label }: TabsProps = $props();

	const id = $props.id();
	// If nobody has chosen, or there's no such tab, show the first one.
	const showing = $derived(Math.max(0, tabs.findIndex((tab) => tab.id === active)));

	// HTML has no tabs of its own, so the arrow keys are up to us.
	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.altKey || event.ctrlKey || event.metaKey) return; // Alt and left means "go back a page".
		const list = event.currentTarget;
		let keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
		if (!vertical && getComputedStyle(list).direction === 'rtl') keys.reverse();

		let next: number;
		if (event.key === keys[0]) next = showing - 1;
		else if (event.key === keys[1]) next = showing + 1;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else return;

		event.preventDefault(); // Or the page would scroll.
		next = (next + tabs.length) % tabs.length; // Past the end goes back round to the start.
		active = tabs[next].id;
		(list.children[next] as HTMLElement).focus();
	}

	// A form won't send, because of a box in this panel. The browser can't show its message
	// in a panel nobody can see, so open the tab.
	function openFor(event: Event & { currentTarget: HTMLElement }, tab: Tab) {
		const panels = event.currentTarget.parentElement!;
		if (panels.querySelector(':scope > :not([hidden]) :invalid')) return; // Something they can see comes first.
		flushSync(() => (active = tab.id)); // Straight away, as a hidden box can't be given the keyboard.
		(event.target as HTMLElement).focus();
	}
</script>

<div class={['tabs', { vertical }]}>
	<div class="names" role="tablist" tabindex="-1" aria-label={label} aria-orientation={vertical ? 'vertical' : 'horizontal'} {onkeydown}>
		{#each tabs as tab, i (tab.id)}
			<button
				type="button"
				role="tab"
				id="{id}-tab-{i}"
				aria-controls="{id}-panel-{i}"
				aria-selected={i === showing}
				tabindex={i === showing ? 0 : -1}
				onclick={() => (active = tab.id)}
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<div class="panels">
		{#each tabs as tab, i (tab.id)}
			<div
				class="panel"
				id="{id}-panel-{i}"
				{...i === showing
					? { role: 'tabpanel', 'aria-labelledby': `${id}-tab-${i}`, tabindex: 0 }
					: { hidden: 'until-found' }}
				onbeforematch={() => (active = tab.id)}
				oninvalidcapture={(event) => openFor(event, tab)}
			>
				{@render panel(tab.id)}
			</div>
		{/each}
	</div>
</div>

<style>
	.names {
		position: relative;
		display: flex;
		flex-wrap: wrap; /* On a phone, more names go on the next line. */
		border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent);
	}

	button {
		min-height: 2.75rem;
		max-width: 100%;
		padding: 0.5em 0.9em;
		border: 0 solid transparent;
		border-bottom-width: 3px;
		background: none;
		color: color-mix(in srgb, currentColor 75%, transparent);
		font: inherit;
		text-align: start;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	button[aria-selected='true'] { border-color: var(--tabs-colour, currentColor); color: inherit; }
	button:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; border-radius: 0.5rem; }
	@media (hover: hover) {
		button:hover { color: inherit; }
	}

	/* In newer browsers, one line sits under whichever name is chosen, so it can slide.
	   Older ones keep the plain border above. */
	@supports (anchor-scope: --chosen) {
		.names { anchor-scope: --chosen; } /* Tabs inside tabs don't share a line. */
		button[aria-selected='true'] { anchor-name: --chosen; border-color: transparent; }
		.names::after {
			content: '';
			position: absolute;
			position-anchor: --chosen;
			inset: calc(anchor(bottom) - 3px) anchor(right) anchor(bottom) anchor(left);
			border-bottom: 3px solid var(--tabs-colour, currentColor); /* High contrast would hide a background. */
			transition: inset 0.25s ease-out;
			pointer-events: none;
		}
		.vertical > .names::after {
			inset-block: anchor(start) anchor(end);
			inset-inline: anchor(start) auto;
			border-width: 0;
			border-inline-start: 3px solid var(--tabs-colour, currentColor);
		}
	}

	.panel { overflow-wrap: break-word; }
	.panel:not([hidden]) { padding-top: 1rem; }
	.panel:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }

	/* The panel goes underneath if there isn't room beside the names. */
	.vertical { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
	.vertical > .names {
		flex-direction: column;
		align-self: start;
		border: 0;
		border-inline-start: 1px solid color-mix(in srgb, currentColor 25%, transparent);
	}
	/* The line goes along the edge instead. */
	.vertical > .names > button { border-width: 0; border-inline-start-width: 3px; }
	.vertical > .panels { flex: 1 1 14rem; min-width: 0; }

	/* Nobody can press a tab without JavaScript, so show everything. */
	@media (scripting: none) {
		.panel[hidden] { display: block; padding-top: 1rem; content-visibility: visible; }
	}

	@media (prefers-reduced-motion: reduce) {
		.names::after { transition: none; }
	}
</style>
