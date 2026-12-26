<!--
  PathMarquee — send pictures or words travelling along any line you can draw.

  Start with:
    <PathMarquee items={['One', 'Two', 'Three']} path="M 0 150 Q 150 0 300 150 T 600 150" viewBox="0 0 600 300">
      {#snippet children(word)}<b>{word}</b>{/snippet}
    </PathMarquee>

  To use your own line, draw it in Figma or Inkscape, export it as an SVG,
  then copy the path's d="…" and the drawing's viewBox="…".

  The browser moves the items (CSS offset-path). JavaScript only changes the speed.
  Inspired by "Marquee Along SVG Path" from Fancy Components (fancycomponents.dev).
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PathMarqueeProps<T> {
		/** What travels along the line. */
		items: T[];
		/** How to draw one item. */
		children: Snippet<[item: T]>;
		/** The line to follow: the d="…" of an SVG path. */
		path: string;
		/** The size of the drawing the line came from: left, top, width, height. */
		viewBox?: string;
		/** Seconds for one trip along the whole line. */
		duration?: number;
		/** How many times to show the list. Raise it to fill a long line. */
		repeat?: number;
		reverse?: boolean;
		/** Speed while the mouse is over it: 1 is full speed, 0 stops. */
		hoverSpeed?: number;
		/** Turn items to follow the line. Set false to keep them upright. */
		turn?: boolean;
		/** Draw the line too. */
		showPath?: boolean;
		/** What this is, for screen readers. */
		label?: string;
		class?: string;
	}
</script>

<script lang="ts" generics="T">
	import { Tween } from 'svelte/motion';

	let { items, children, path, viewBox = '0 0 100 100', duration = 30, repeat = 3, reverse = false,
		hoverSpeed = 0.25, turn = true, showPath = false, label = 'Moving gallery', class: className = '' }: PathMarqueeProps<T> = $props();

	let stage: HTMLElement;
	let shownWidth = $state(0);
	let paused = $state(false);
	let hovering = $state(false);
	let focused = $state(false);

	const [left, top, width, height] = $derived(viewBox.trim().split(/[\s,]+/).map(Number));
	// The line is drawn at its original size, then everything is scaled to fit the space.
	const scale = $derived(shownWidth ? shownWidth / width : 1);

	const copies = $derived(Math.max(1, Math.floor(repeat)));
	const total = $derived(items.length * copies);

	// Ease between speeds, so the items glide to a stop instead of freezing.
	const speed = new Tween(1, { duration: 500 });
	$effect(() => {
		speed.target = paused || focused ? 0 : hovering ? hoverSpeed : 1;
	});
	$effect(() => {
		void total; // new items need the same speed and clock as the rest
		const animations = [...stage.children].flatMap((item) => item.getAnimations());
		const clock = animations[0]?.currentTime ?? 0;
		for (const animation of animations) {
			animation.playbackRate = speed.current;
			animation.currentTime = clock;
		}
	});

	/** A tap or a click gives focus too, and stopping for those would stop it for good. */
	function stopForKeyboard(event: FocusEvent) {
		focused = (event.target as Element).matches(':focus-visible');
	}

	/** Links in the extra copies can be clicked, but Tab skips them. */
	function skipWithTab(copy: Element) {
		void items; // new items may bring new links
		for (const control of copy.querySelectorAll<HTMLElement>('a, button, input, select, textarea, [tabindex]')) {
			control.tabIndex = -1;
		}
	}
</script>

<div class={['path-marquee', className]}>
	<div
		class="window"
		role="group"
		aria-label={label}
		style:aspect-ratio="{width} / {height}"
		bind:clientWidth={shownWidth}
		onpointerenter={(event) => (hovering = event.pointerType === 'mouse')}
		onpointerleave={() => (hovering = false)}
		onfocusin={stopForKeyboard}
		onfocusout={() => (focused = false)}
	>
		{#if showPath}
			<svg {viewBox} aria-hidden="true"><path d={path} /></svg>
		{/if}

		<ul role="list"
			bind:this={stage}
			style:width="{width}px"
			style:height="{height}px"
			style:transform="scale({scale}) translate({-left}px, {-top}px)"
			style:--path={`path("${path}")`}
			style:--duration="{duration}s"
			style:--direction={reverse ? 'reverse' : 'normal'}
			style:--turn={turn ? 'auto' : '0deg'}
			style:--middle="{left + width / 2}px {top + height / 2}px"
		>
			{#each { length: copies }, copy}
				{#each items as item, i (i)}
					<!-- A negative delay starts each item part-way along, so they're evenly spaced.
					     Only the first copy is read aloud and reached with Tab. -->
					<li
						style:animation-delay="{(-(copy * items.length + i) / total) * duration}s"
						aria-hidden={copy > 0 || undefined}
						{@attach copy > 0 && skipWithTab}
					>
						{@render children(item)}
					</li>
				{/each}
			{/each}
		</ul>
	</div>

	<button type="button" onclick={() => (paused = !paused)}>{paused ? 'Resume' : 'Pause'} motion</button>
</div>

<style>
	.window {
		position: relative;
		overflow: clip;
		isolation: isolate; /* keeps the items' z-index inside */
	}

	svg {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		fill: none;
		stroke: var(--path-marquee-line, color-mix(in srgb, currentColor 25%, transparent));
		stroke-width: 1.5;
	}

	ul {
		position: absolute;
		top: 0;
		left: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		transform-origin: 0 0;
	}

	li {
		position: absolute;
		top: 0;
		left: 0;
		margin: 0;
		inline-size: max-content;
		offset-path: var(--path);
		offset-rotate: var(--turn);
		animation: travel var(--duration) linear infinite var(--direction);
	}

	/* z-index rises along the way, so items pass over each other where the line crosses. */
	@keyframes travel {
		from { offset-distance: 0%; z-index: 0; }
		to { offset-distance: 100%; z-index: 1000; }
	}

	/* A link could be anywhere on the line, even out of sight. When Tab reaches one,
	   its item steps out into the middle, and goes back when you move on. */
	li:has(:global(:focus-visible)) {
		offset-path: none;
		translate: var(--middle);
		transform: translate(-50%, -50%);
		z-index: 1001 !important; /* beats the animation's z-index */
	}

	button {
		margin-block-start: 0.6rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	/* The items still spread out along the line. They just stay where they are. */
	@media (prefers-reduced-motion: reduce) {
		li { animation-play-state: paused; }
		button { display: none; }
	}
</style>
