<!--
  SegmentedControl — for giving an answer: a few choices in a row, and you pick one.
  The highlight slides across to it.

  Underneath, it's a set of radio buttons. So the browser does the arrow keys, forms
  and screen readers, and it works before any JavaScript arrives.

  To swap what's below it, use Tabs instead.

  To change the colours, set --segmented-colour and --segmented-ink.

  No dependencies beyond Svelte 5.
  Start with <SegmentedControl label="View" options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]} bind:value />.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface SegmentedOption {
		/** What you get in value, and what a form sends. */
		value: string;
		/** What people read. */
		label: string;
		/** Still shown, but can't be picked. For something that's sold out, say. */
		disabled?: boolean;
	}

	export interface SegmentedControlProps {
		/** What they're choosing. Screen readers say this. */
		label: string;
		options: SegmentedOption[];
		/** The one that's picked. Use bind:value. */
		value?: string;
		/** What to call the answer in a form. */
		name?: string;
		/** Draws each choice your own way, such as a picture. Screen readers still say its label. */
		choice?: Snippet<[SegmentedOption]>;
	}
</script>

<script lang="ts">
	let { label, options, value = $bindable(''), name, choice }: SegmentedControlProps = $props();

	const id = $props.id();
	const start = value;

	const group = {
		get picked() { return value; },
		// Svelte sends null when a reset button is pressed, so go back to the start.
		set picked(next: string | null) { value = next ?? start; }
	};
</script>

<div class="segmented" role="radiogroup" aria-label={label}>
	{#each options as option (option.value)}
		<label>
			<input
				type="radio"
				name={name ?? id}
				value={option.value}
				defaultChecked={option.value === start}
				bind:group={group.picked}
				disabled={option.disabled}
				aria-label={choice ? option.label : undefined}
			/>
			<span class="face">
				{#if choice}{@render choice(option)}{:else}{option.label}{/if}
			</span>
		</label>
	{/each}
</div>

<style>
	/* It follows the page's theme, or the computer's if the page hasn't got one. */
	.segmented { color-scheme: light dark; }
	:global([data-theme='light']) .segmented { color-scheme: light; }
	:global([data-theme='dark']) .segmented { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .segmented { color-scheme: light; }

	.segmented {
		--colour: var(--segmented-colour, light-dark(#fff, #5b6476));
		--ink: var(--segmented-ink, light-dark(#14181f, #fff));
		position: relative;
		isolation: isolate; /* So the highlight can go behind the words, but not behind the page. */
		display: inline-flex;
		flex-wrap: wrap; /* On a phone, more choices go on the next line. */
		box-sizing: border-box;
		max-width: 100%;
		padding: 0.25rem;
		border-radius: 0.75rem;
		background: light-dark(#e6e8ec, #30343d);
		color: light-dark(#474e5a, #ccd1d9);
		vertical-align: middle;
	}

	label {
		position: relative;
		flex: 1 1 auto;
		display: flex;
		min-width: 0;
		cursor: pointer;
	}

	/* Still there for the keyboard and screen readers, and as big as the whole choice. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}

	.face {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4em;
		box-sizing: border-box;
		min-width: 0;
		min-height: 2.25rem;
		padding: 0.3em 0.9em;
		border-radius: 0.55rem;
		font-size: 0.9em;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
		transition: color 0.2s;
	}
	@media (pointer: coarse) {
		.face { min-height: 2.75rem; } /* Room for a thumb. */
	}

	input:checked + .face { background: var(--colour); color: var(--ink); }
	input:focus-visible + .face { outline: 2px solid currentColor; outline-offset: -3px; }
	input:disabled + .face { opacity: 0.55; text-decoration: line-through; }
	label:has(:disabled) { cursor: not-allowed; }

	/* In newer browsers, one highlight sits wherever the picked choice is, so it can slide.
	   Older ones keep the plain background above. */
	@supports (anchor-scope: --picked) {
		.segmented { anchor-scope: --picked; } /* Two on a page don't share a highlight. */
		input:checked + .face { anchor-name: --picked; background: none; }

		.segmented:has(:checked)::before {
			content: '';
			position: absolute;
			position-anchor: --picked;
			inset: anchor(top) anchor(right) anchor(bottom) anchor(left);
			z-index: -1;
			border-radius: 0.55rem;
			background: var(--colour);
			box-shadow: 0 1px 3px #0003;
			transition: inset 0.25s ease-out;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.face, .segmented:has(:checked)::before { transition: none; }
	}

	/* High contrast takes away our colours, so use the computer's own. */
	@media (forced-colors: active) {
		.segmented { border: 1px solid; }
		input:checked + .face { forced-color-adjust: none; background: Highlight; color: HighlightText; }
	}
</style>
