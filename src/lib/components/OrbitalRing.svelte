<!--
  OrbitalRing: things going round in a circle.

    <OrbitalRing items={moons} label="Moons">
      {#snippet item(moon)}{moon}{/snippet}
    </OrbitalRing>

  Copy this file. It needs nothing else. OrbitalRing.md has the rest.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface OrbitalRingProps<T> {
		/** What goes round. */
		items: T[];
		/** Draws one item. */
		item: Snippet<[T, number]>;
		/** Stays in the middle. */
		center?: Snippet;
		/** What the items are. Screen readers say this. */
		label?: string;
		/** How long once round takes. */
		seconds?: number;
		/** Goes the other way. */
		reverse?: boolean;
	}
</script>

<script lang="ts" generics="T">
	let { items, item, center, label, seconds = 20, reverse = false }: OrbitalRingProps<T> = $props();

	const time = $derived(seconds > 0 ? seconds : 20);
	let paused = $state(false);
</script>

<div class={['orbital-fit', { paused, reverse }]} style:--time="{time}s">
	<div class="circle">
		<!--
			Each item sits at the top of an invisible arm, which turns. The item turns back
			by the same amount, so it stays the right way up. A negative delay starts each
			one part of the way round, which spaces them out.
		-->
		<!-- Safari forgets a list is one without its bullets, unless told. -->
		<ul class="orbital-ring" role="list" aria-label={label}>
			<!-- A new number of items means new spacing, so they all start again together. -->
			{#key items.length}
				{#each items as data, i (i)}
					<li style:--delay="{i ? (-time * i) / items.length : 0}s">
						<div class="orbital-ring__slot">{@render item(data, i)}</div>
					</li>
				{/each}
			{/key}
		</ul>
		{#if center}
			<div class="center">{@render center()}</div>
		{/if}
	</div>
	<!-- In the corner, where the circle never reaches. -->
	<button type="button" aria-label="Pause" aria-pressed={paused} onclick={() => (paused = !paused)}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} /></svg>
	</button>
</div>

<style>
	.orbital-fit {
		position: relative;
		width: 100%;
		max-width: var(--orbit-size, 25rem);
		aspect-ratio: 1;
		height: fit-content; /* Or a row with something tall beside it stretches it into an oval. */
		margin: 0 auto;
		overflow: hidden; /* For Safari 15 and older, which doesn't know the next line. */
		overflow: clip; /* The corners of the turning arms mustn't widen the page. */
	}

	.circle {
		position: absolute;
		inset: 1.5rem; /* Room for a shadow or glow on an item at the edge. Padding here made an oval in Safari. */
	}

	/* A line for them to go round, if you set --orbit-path. It runs through the middle of each item. */
	.circle::before {
		content: '';
		position: absolute;
		inset: calc(min(var(--orbit-item, 5rem), 30%) / 2);
		border: var(--orbit-path, none);
		border-radius: 50%;
	}

	ul {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		pointer-events: none; /* The arms lie on top of each other. Only the items can be pressed. */
	}

	.orbital-ring__slot {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: min(var(--orbit-item, 5rem), 30%);
		aspect-ratio: 1;
		min-height: 0; /* Stays square, so long words spill evenly and it keeps to the circle. */
		text-align: center;
		pointer-events: auto;
	}

	li,
	.orbital-ring__slot {
		animation: turn var(--time) var(--delay) linear infinite;
	}

	.orbital-ring__slot,
	.reverse li {
		animation-direction: reverse;
	}

	.reverse .orbital-ring__slot {
		animation-direction: normal;
	}

	@keyframes turn {
		from { rotate: 0turn; }
		to { rotate: 1turn; }
	}

	.center {
		position: absolute;
		top: 50%;
		left: 50%;
		translate: -50% -50%;
		width: max-content;
		max-width: 40%;
		text-align: center;
	}

	/* Still for the button, and while somebody is on it, so nobody has to chase a link.
	   Two rules on purpose: an older browser throws away the whole of a rule with :has in it. */
	.paused :is(li, .orbital-ring__slot) {
		animation-play-state: paused;
	}

	.circle:has(:global(:focus-visible)) :is(li, .orbital-ring__slot) { /* Global, as your items are not ours. */
		animation-play-state: paused;
	}

	/* Only a mouse: a tap counts as pointing until you tap somewhere else. */
	@media (hover: hover) {
		.circle:hover :is(li, .orbital-ring__slot) {
			animation-play-state: paused;
		}
	}

	button {
		position: absolute;
		right: 0;
		bottom: 0;
		display: grid;
		place-items: center;
		width: 2.75rem; /* Big enough for a thumb. */
		height: 2.75rem;
		padding: 0;
		border: 1px solid transparent; /* Shows the shape in high contrast. */
		border-radius: 50%;
		background: rgba(15, 17, 28, 0.78); /* Dark, with a pale picture, so it shows on anything. */
		color: #f8fafc;
		cursor: pointer;
	}

	svg {
		width: 1.125rem;
		fill: currentColor;
	}

	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -4px;
	}

	/* Less movement: everything stays where its delay put it, evenly spaced. */
	@media (prefers-reduced-motion: reduce) {
		li,
		.orbital-ring__slot {
			animation-play-state: paused !important;
		}
		button {
			display: none;
		}
	}
</style>
