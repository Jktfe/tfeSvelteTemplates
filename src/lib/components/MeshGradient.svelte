<!--
  MeshGradient — soft pools of colour that flow behind your words.

  CSS does all of it, so it works without JavaScript. With less motion, the
  colours hold still. Screen readers only find what you put inside.

  No dependencies beyond Svelte 5.
  Start with <MeshGradient><h1>Hello</h1></MeshGradient>.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface MeshGradientProps {
		/** The first colour fills the back. Each of the others is a pool that floats about on it. */
		colors?: string[];
		/** 2 is twice as fast. */
		speed?: number;
		/** Holds the colours still. */
		paused?: boolean;
		/** What goes on top. */
		children?: Snippet;
		class?: string;
	}

	/** Deep enough for white words to stay readable, wherever the colours drift. */
	const NORTHERN_LIGHTS = ['#0a0a1a', '#0f7a4d', '#0e7490', '#1d4ed8', '#0f766e', '#6d28d9', '#15803d', '#0369a1'];
</script>

<script lang="ts">
	let { colors = NORTHERN_LIGHTS, speed = 1, paused = false, children, class: className }: MeshGradientProps = $props();

	const [back, ...pools] = $derived(colors);
</script>

<div class={['mesh', { paused }, className]} style:background-color={back} style:--speed={speed}>
	<div class="pools" aria-hidden="true">
		{#each pools as color, i (i)}
			<span style:--color={color} style:--i={i}></span>
		{/each}
	</div>
	{@render children?.()}
</div>

<style>
	.mesh {
		position: relative;
		isolation: isolate; /* Keeps the colours behind your words, but in front of the page. */
		min-height: 18rem;
		color: #ffffff;
	}

	.pools {
		position: absolute;
		inset: 0;
		z-index: -1;
		overflow: hidden;
		border-radius: inherit;
	}

	/* Each pool fades out towards its edge, so it needs no blur. */
	span {
		/* Turning this far each time spreads things evenly. Sunflowers place their seeds the same way. */
		--angle: calc(var(--i) * 137.5deg);
		position: absolute;
		top: calc(sin(var(--angle)) * 40%);
		left: calc(cos(var(--angle)) * 40%);
		width: 100%;
		height: 100%;
		background: radial-gradient(closest-side, var(--color), transparent);
	}

	/* One animation goes side to side, and the other goes up and down. They take
	   different times, so each pool wanders, and no two move together. */
	@media (prefers-reduced-motion: no-preference) {
		span {
			animation:
				across calc((5s + var(--i) * 0.3s) / var(--speed)) calc(var(--i) * -3s) ease-in-out infinite alternate,
				down calc((7s + var(--i) * 0.5s) / var(--speed)) calc(var(--i) * -5s) ease-in-out infinite alternate;
		}
		.paused span {
			animation-play-state: paused;
		}
	}

	@keyframes across {
		from {
			translate: -35%;
		}
		to {
			translate: 35%;
		}
	}

	@keyframes down {
		from {
			transform: translateY(-35%) scale(0.8);
		}
		to {
			transform: translateY(35%) scale(1.2);
		}
	}
</style>
