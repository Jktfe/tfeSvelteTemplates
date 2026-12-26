<!--
  TextDiagram — write a few words, get a flow chart.

  Start with:
    <TextDiagram text={`flowchart TD
      A[Boil the kettle] ==> B[Make the tea]`} />

  TD draws it from the top down, and LR from left to right.
  The words are Mermaid, which GitHub, Notion and Obsidian understand too.

  Pele (npm install pele) does the drawing. It treats the text as words,
  not code. If strangers will write your diagrams, read the guide's safety part first.
-->
<script lang="ts" module>
	import { register, render, PeleError } from 'pele/core';
	import flowchart from 'pele/diagrams/flowchart';

	// Pele can draw 30 kinds of diagram. Asking for only this one keeps your page small.
	register(flowchart);

	export interface TextDiagramProps {
		/** The flow chart, in Mermaid's words. */
		text: string;
		/** What it shows, for screen readers. */
		label?: string;
		class?: string;
	}
</script>

<script lang="ts">
	let { text, label = 'Flow chart', class: className = '' }: TextDiagramProps = $props();

	const id = $props.id();
	let width = $state(0);
	const SMALLEST = 0.8; // 1 is full size

	/** Kept while someone is half-way through typing, so the drawing doesn't vanish. */
	let last = { svg: '', width: 0 };

	const diagram = $derived.by(() => {
		try {
			last = render(text, {
				idPrefix: id,
				maxWidth: width || undefined, // If a wide chart won't fit, Pele turns it to run downwards.
				images: false // Don't fetch pictures from other people's sites.
			});
			return { ...last, problem: '' };
		} catch (error) {
			const line = error instanceof PeleError ? error.line : 0;
			return {
				...last,
				problem: line ? `Line ${line} doesn't make sense yet.` : 'Start with flowchart TD or flowchart LR.'
			};
		}
	});
</script>

<div class={['text-diagram', className]} role="group" aria-label={label}>
	<!-- It shrinks a little to fit, then scrolls sideways, so the words never get too small to read. -->
	<!-- tabindex lets people scroll it with the arrow keys. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="drawing"
		bind:clientWidth={width}
		style:--smallest="{diagram.width * SMALLEST}px"
		tabindex={width && diagram.width * SMALLEST > width ? 0 : undefined}
	>
		<!-- The server guesses how wide letters are, and the browser measures them, so their drawings differ slightly. -->
		<!-- Pele turns the words into plain text before they get here. tests/text-diagram.spec.ts tries to get code past it. -->
		<!-- eslint-disable svelte/no-at-html-tags, svelte/no-unused-svelte-ignore -->
		<!-- svelte-ignore hydration_html_changed -->
		{@html diagram.svg}
	</div>
	<p role="status">{diagram.problem}</p>
</div>

<style>
	.text-diagram {
		min-inline-size: 0; /* In a flex or grid layout, scroll instead of stretching the column. */
		color-scheme: light dark;
		--pele-bg: light-dark(#fffdf7, #1b1e25);
		--pele-fg: light-dark(#22252b, #f1f3f7);
		--pele-line: light-dark(#5a6270, #a6afbf);
		--pele-surface: light-dark(#ffe9b8, #33405c);
		--pele-surface-alt: light-dark(#f3ecdc, #272c37);
		--pele-border: light-dark(#a8741a, #8fb0ee);
		--pele-radius: 10px;
		padding: 1.25rem;
		border-radius: 14px;
		background: var(--pele-bg);
		color: var(--pele-fg);
	}

	:global([data-theme='light']) .text-diagram { color-scheme: light; }
	:global([data-theme='dark']) .text-diagram { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .text-diagram { color-scheme: light; }

	.drawing {
		overflow-x: auto;
	}

	.drawing:focus-visible {
		outline: 3px solid var(--pele-border);
		outline-offset: 4px;
	}

	.drawing :global(svg) {
		min-width: var(--smallest);
		display: block;
		margin-inline: auto;
	}

	p {
		margin: 1rem 0 0;
		text-align: center;
	}

	p:empty {
		display: none;
	}
</style>
