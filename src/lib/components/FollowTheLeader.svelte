<!--
  FollowTheLeader — a duck and her ducklings follow your hand round a section.

  Wrap it round anything. Your links, buttons and words work as they did before.
  On a touch screen, they run to wherever you tap. With less motion, or without
  JavaScript, they wait in a row along the bottom.

  No dependencies beyond Svelte 5.
  Start with:
    <FollowTheLeader followers={[duck, duckling, duckling]}><section>…</section></FollowTheLeader>
  where duck and duckling are snippets that draw them, facing left.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface FollowTheLeaderProps {
		/** What they follow you round. Leave some room at the bottom, where they wait. */
		children: Snippet;
		/** Who follows, starting with the leader: snippets that draw them, or words. Draw them facing left. */
		followers: (string | Snippet)[];
		/** The last one doesn't set off until you stop. */
		late?: boolean;
	}
</script>

<script lang="ts">
	let { children, followers, late = false }: FollowTheLeaderProps = $props();

	/** Where the hand is, in pixels from the top left. Until there's one, CSS has them wait at the bottom. */
	let hand = $state.raw<{ x: number; y: number }>();
	/** Which way they're facing: 1 is right, and -1 is left. */
	let way = $state(1);
	let turnedAt = 0;
	let lastMove = '';

	function lead(event: PointerEvent & { currentTarget: HTMLElement }) {
		// A moving finger is probably scrolling the page, so wait for a tap.
		if (event.type === 'pointermove' && event.pointerType === 'touch') return;
		// Safari says the hand has moved whenever the page scrolls, even if it's still.
		const move = `${event.clientX} ${event.clientY}`;
		if (event.type === 'pointermove' && move === lastMove) return;
		lastMove = move;

		const box = event.currentTarget.getBoundingClientRect();
		hand = { x: event.clientX - box.left, y: event.clientY - box.top };
		if (Math.abs(hand.x - turnedAt) < 10) return; // A shaky hand shouldn't make them dizzy.
		way = hand.x > turnedAt ? 1 : -1;
		turnedAt = hand.x;
	}
</script>

<!-- This only watches the pointer. The keyboard works on whatever is inside. -->
<div class="follow-the-leader" role="presentation" onpointermove={lead} onpointerup={lead}>
	{@render children()}
	<div
		class={['tfe-parade', { 'tfe-late': late }]}
		aria-hidden="true"
		style:--count={followers.length}
		style:--x={hand && `${hand.x}px`}
		style:--y={hand && `${hand.y}px`}
		style:--way={way}
	>
		{#each followers as follower, i (i)}
			<span class="tfe-follower" style:--place={i}>{#if typeof follower === 'string'}{follower}{:else}{@render follower()}{/if}</span>
		{/each}
	</div>
</div>

<style>
	.follow-the-leader {
		position: relative;
	}

	/* It covers the whole section, but presses go straight through it. */
	.tfe-parade {
		--size: var(--follower-size, 2rem);
		container-type: size; /* So 100cqw and 100cqh are the section's own width and height. */
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
		user-select: none;
		-webkit-user-select: none;
	}

	/* Everybody has a spot in the line, behind the leader. */
	.tfe-follower {
		--behind: calc(var(--way) * var(--size) * (var(--place) + 0.3 * min(var(--place), 1)));
		--middle: calc(50cqw + var(--size) * (var(--count) - 1) / 2);
		--across: calc(var(--middle) - var(--behind));
		--down: 100cqh;
		position: absolute;
		top: 0;
		left: 0;
		font-size: var(--size);
		line-height: 1;
		/* Stay inside the section. 50% and 100% put their feet on the spot, whatever their size. */
		translate: calc(clamp(0.7em, var(--across), 100cqw - 0.7em) - 50%) calc(clamp(1em, var(--down), 100cqh - var(--size) / 4) - 100%);
		scale: calc(var(--way) * -1) 1; /* They look left, so turn them round to go right. */
	}

	/* A drawing or a picture takes the same room as a letter would. */
	.tfe-follower > :global(:where(svg, img)) {
		display: block;
		width: 1em;
		height: 1em;
		object-fit: contain; /* A wide or tall one keeps its shape. */
	}

	.tfe-follower:first-child {
		font-size: calc(var(--size) * 1.6);
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Each one is slower than the one in front. That's all it takes to make a line. */
		.tfe-follower {
			--across: calc(var(--x, var(--middle)) - var(--behind));
			--down: calc(var(--y, 100cqh) + var(--size) * 1.8); /* Just under the hand, so you can see what you're pointing at. */
			transition:
				translate calc(0.25s + var(--place) * 0.14s) var(--wait, 0s) cubic-bezier(0.2, 0.7, 0.3, 1),
				scale 0s calc(var(--place) * 0.08s);
		}

		/* Every move of the hand starts this wait again, so it only sets off when you stop. */
		.tfe-late .tfe-follower:last-child:not(:first-child) {
			--wait: 0.6s;
		}
	}
</style>
