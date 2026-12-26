<!--
  Accordion — a list of questions, and pressing one opens its answer.

  Each one is the browser's own <details>. So the browser does the opening, the keyboard
  and screen readers, and it works before any JavaScript arrives.

  To show a few views of one thing, with one always open, use Tabs instead.

  It takes the colour of the words around it. To change the arrows, set --accordion-colour.

  No dependencies beyond Svelte 5.
  Start with <Accordion items={[{ id: 'why', title: 'Why?', content: 'Why not?' }]} />.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface AccordionItem {
		/** A name for your code to use. Each one must be different. */
		id: string;
		/** The question. */
		title: string;
		/** The answer, in plain words. For links, lists or pictures, use the answer snippet. */
		content?: string;
		/** Is it open to begin with? */
		open?: boolean;
	}

	export interface AccordionProps {
		items: AccordionItem[];
		/** Lets several be open at once. Otherwise, opening one closes the others. */
		multiple?: boolean;
		/** Draws each answer your own way. It's given the item. */
		answer?: Snippet<[AccordionItem]>;
	}
</script>

<script lang="ts">
	let { items, multiple = false, answer }: AccordionProps = $props();

	/** Sharing a name is what makes the browser close the others. */
	const name = $props.id();
	// If only one can be open, it's the first that asks.
	const first = $derived(items.find((item) => item.open)?.id);

	// If a long answer above has just closed, everything moves up, and the question somebody
	// pressed can go off the top of the screen. So scroll it back to where it was before they notice.
	function stayPut(event: Event & { currentTarget: HTMLElement }) {
		const question = event.currentTarget;
		const top = () => question.getBoundingClientRect().top;
		const before = top();
		requestAnimationFrame(() => {
			// It might be in a box that scrolls, such as a dialog, so try each thing around it.
			for (let box = question.parentElement; box; box = box.parentElement) {
				box.scrollBy({ top: top() - before, behavior: 'instant' });
			}
		});
	}

	// Below, `open` is only mentioned for those that start open. With open={false} on the rest,
	// Svelte would shut the one somebody is reading whenever items changed.

	// A form won't send, because of a box in this answer. The browser can't show its message
	// in an answer nobody can see, so open it.
	function openFor(event: Event & { currentTarget: HTMLDetailsElement }) {
		const details = event.currentTarget;
		if (details.parentElement!.querySelector(':scope > [open] :invalid')) return; // Something they can see comes first.
		details.open = true;
		(event.target as HTMLElement).focus();
	}
</script>

<div class="accordion">
	{#each items as item (item.id)}
		<details
			name={multiple ? undefined : name}
			{...item.open && (multiple || item.id === first) ? { open: true } : {}}
			oninvalidcapture={openFor}
		>
			<summary onclick={stayPut}><h3>{item.title}</h3></summary>
			<div class="fold">
				<div class="answer">
					{#if answer}{@render answer(item)}{:else}{item.content}{/if}
				</div>
			</div>
		</details>
	{/each}
</div>

<style>
	.accordion {
		border: 1px solid color-mix(in srgb, currentColor 25%, transparent);
		border-radius: 0.5rem;
		overflow-wrap: anywhere; /* Even a very long word fits. */
	}
	details + details { border-top: 1px solid color-mix(in srgb, currentColor 25%, transparent); }

	summary {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.875rem 1rem;
		border-radius: 0.5rem;
		cursor: pointer;
		list-style: none; /* Takes away the browser's own arrow. */
	}
	summary::-webkit-details-marker { display: none; } /* The same, for older Safari. */
	summary:focus-visible { outline: 2px solid; outline-offset: -3px; }
	@media (hover: hover) {
		summary:hover { background: color-mix(in srgb, currentColor 7%, transparent); }
	}

	h3 {
		flex: 1;
		margin: 0;
		font: inherit;
		font-weight: 600;
	}

	/* The arrow is two sides of a small square, turned round. */
	summary::after {
		content: '';
		flex: none;
		width: 0.5em;
		height: 0.5em;
		border: solid var(--accordion-colour, currentColor);
		border-width: 0 2px 2px 0;
		transform: translateY(-25%) rotate(45deg);
	}
	details[open] > summary::after { transform: translateY(25%) rotate(225deg); }

	.answer { padding: 0.25rem 1rem 1rem; }

	/* Opening smoothly: the row that holds the answer grows from nothing to as tall as it needs.
	   It closes at once, so that stayPut knows where everything will be.
	   Browsers that don't know ::details-content open it straight away. */
	details::details-content {
		display: grid;
		grid-template-rows: 0fr;
	}
	details[open]::details-content { grid-template-rows: 1fr; }
	.fold { min-width: 0; min-height: 0; }

	@media (prefers-reduced-motion: no-preference) {
		summary::after { transition: transform 0.25s; }
		details[open]::details-content { transition: grid-template-rows 0.25s; }
		details[open] > .fold { animation: tidy 0.25s; }
	}
	/* Nothing sticks out while it's sliding. Afterwards, a menu or a tooltip in the answer can. */
	@keyframes tidy { from, to { overflow: hidden; } }
</style>
