<!--
  Stepper — how far through something you are: a row of numbers, joined by lines,
  with ticks on the steps you've finished.

  In a narrow space, only the current step shows its name, under the numbers.

  Pass onSelect to let people press a finished step and go back to it.
  To change the colour, set --stepper-color. Any colour is safe.

  No dependencies beyond Svelte 5.
  Start with <Stepper steps={['Basket', 'Address', 'Pay']} current={1} />.
-->
<script lang="ts" module>
	export interface StepperProps {
		/** The name of each step, in order. */
		steps: string[];
		/** Where you are, counting from 0. When everything is done, use steps.length. */
		current?: number;
		/** Runs when someone presses a step they've reached. Without it, the steps can't be pressed. */
		onSelect?: (index: number) => void;
		/** Goes down the page instead of across it. */
		vertical?: boolean;
		/** What the steps are for. Screen readers say this. */
		label?: string;
	}
</script>

<script lang="ts">
	let { steps, current = 0, onSelect, vertical = false, label = 'Progress' }: StepperProps = $props();
</script>

{#snippet inside(step: string, i: number)}
	<span class="marker" aria-hidden="true">
		<span class="number">{i + 1}</span>
		<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" /></svg>
	</span>
	<span class="name" aria-hidden="true">{step}</span>
	<span class="spoken">Step {i + 1} of {steps.length}{i < current ? ', done' : ''}: {step}</span>
{/snippet}

<div class={['stepper', { vertical, many: steps.length > 5 }]}>
	<ol role="list" aria-label={label}>
		{#each steps as step, i (i)}
			<li class={{ done: i < current, now: i === current }}>
				{#if onSelect}
					<!-- Steps to come are buttons too, switched off. If they turned into something else
					     when you're sent back, the keyboard would lose its place. -->
					<button
						type="button"
						class="step"
						aria-current={i === current ? 'step' : undefined}
						aria-disabled={i > current}
						tabindex={i > current ? -1 : undefined}
						onclick={() => i <= current && onSelect(i)}
					>
						{@render inside(step, i)}
					</button>
				{:else}
					<span class="step" aria-current={i === current ? 'step' : undefined}>
						{@render inside(step, i)}
					</span>
				{/if}
			</li>
		{/each}
	</ol>

	<!-- For narrow spaces. The list above already says all this to screen readers. -->
	{#if !vertical && steps.length}
		<p aria-hidden="true">
			{#if current >= steps.length}
				All done
			{:else if steps[current]}
				Step {current + 1} of {steps.length} <strong>{steps[current]}</strong>
			{/if}
		</p>
	{/if}
</div>

<style>
	.stepper {
		/* Some of the text's own colour keeps pale colours visible, on light pages and dark ones. */
		--strong: color-mix(in srgb, var(--stepper-color, #2563eb) 55%, currentColor);
		--faint: color-mix(in srgb, currentColor 45%, transparent);
		container: stepper / inline-size;
		/* The width to use when a parent shrinks to fit. Without it, that would be nothing. */
		contain-intrinsic-inline-size: 20rem;
		min-width: 0; /* But let a flex row make it narrower. */
	}

	ol {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		--line: var(--faint);
		position: relative;
		flex: 1;
		min-width: 0;
	}

	li:is(.done, .now) { --line: var(--strong); }

	.step {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: 6px 0;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.9em;
		line-height: 1.3;
		text-align: center;
	}

	button { cursor: pointer; }
	button[aria-disabled='true'] { cursor: default; }
	button:focus-visible { outline: 2px solid currentColor; }
	@media (hover: hover) {
		button[aria-disabled='false']:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
	}

	.marker {
		display: grid;
		place-items: center;
		flex: none;
		box-sizing: border-box;
		width: min(2rem, 100% - 4px); /* Narrower when there are lots of steps on a phone. */
		height: 2rem;
		border: 2px solid var(--line);
		border-radius: 1rem;
		font-size: 0.9rem;
		font-weight: 600;
		transition: 0.3s;
	}
	.marker > * { grid-area: 1 / 1; }

	.done .marker { background: color-mix(in srgb, var(--stepper-color, #2563eb) 30%, transparent); }
	.now .marker { border-width: 4px; }
	.now .name { font-weight: 700; }

	/* The tick is always there, so that it can draw itself when a step is finished. */
	svg {
		width: 80%;
		fill: none;
		stroke: currentColor;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		opacity: 0;
		transition: 0.3s;
	}
	.done svg { stroke-dashoffset: 0; opacity: 1; }
	.done .number { visibility: hidden; }

	/* The line to the next step. It's a border because high-contrast mode hides backgrounds. */
	li:not(:last-child)::after {
		content: '';
		position: absolute;
		top: calc(6px + 1rem - 1px);
		inset-inline-start: calc(50% + 1.25rem);
		width: calc(100% - 2.5rem);
		border: 0 solid var(--faint);
		border-top-width: 2px;
		pointer-events: none;
	}
	li.done:not(:last-child)::after { border-color: var(--strong); }

	.vertical ol { flex-direction: column; }
	.vertical .step {
		flex-direction: row;
		gap: 0.75rem;
		min-height: 3.75rem;
		padding-inline: 6px;
		align-items: flex-start;
		text-align: start;
	}
	.vertical .marker { width: 2rem; }
	.vertical .name { padding-top: 0.4rem; min-width: 0; }
	.vertical li:not(:last-child)::after {
		top: calc(6px + 2.25rem);
		bottom: calc(0.25rem - 6px);
		inset-inline-start: calc(6px + 1rem - 1px);
		width: 0;
		border-width: 0;
		border-inline-start-width: 2px;
	}

	.name { max-width: 100%; overflow-wrap: break-word; }
	p { display: none; margin: 0.4rem 0 0; text-align: center; overflow-wrap: break-word; }
	strong { display: block; }

	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Too narrow for every name, so show the current one underneath. More steps need more room. */
	@container stepper (max-width: 36rem) {
		.stepper:not(.vertical) .name { display: none; }
		p { display: block; }
	}
	@container stepper (max-width: 50rem) {
		.many:not(.vertical) .name { display: none; }
		.many p { display: block; }
	}

	@media (prefers-reduced-motion: reduce) {
		.marker, svg { transition: none; }
	}
</style>
