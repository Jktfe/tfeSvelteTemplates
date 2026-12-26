<!-- CRTScreen gives ordinary HTML the glow of an old television.
     Start with <CRTScreen>Good evening.</CRTScreen> -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	export type ProfileName = 'amber' | 'green' | 'broadcast';
	interface Props {
		/** Ordinary text, pictures or controls to show inside the glass. */
		children: Snippet;
		/** Amber and green mimic old monitors. Broadcast uses white lettering. */
		profile?: ProfileName;
		/** Add a slow travelling band and a pause button. Off by default. */
		roll?: boolean;
		/** Extra classes on the screen. */
		class?: string;
	}

	let { children, profile = 'amber', roll = false, class: extraClass = '' }: Props = $props();
	let paused = $state(false);
</script>

<div class={['crt-screen', extraClass]} data-profile={profile}>
	{@render children()}
	{#if roll}
		<div class={['crt-roll', { paused }]} aria-hidden="true"></div>
		<button type="button" onclick={() => (paused = !paused)}
			>{paused ? 'Resume the picture' : 'Pause the picture'}</button
		>
	{/if}
</div>

<style>
	.crt-screen {
		color-scheme: dark;
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		max-width: 100%;
		min-width: 0;
		padding: clamp(0.75rem, 5%, 2rem);
		overflow-wrap: anywhere;
		border: 4px solid #282933;
		border-radius: min(9%, 3rem) / min(12%, 3rem);
		/* Keep this separate so browsers without color-mix() still get dark glass. */
		background-color: #090e14;
		background-image:
			radial-gradient(ellipse, color-mix(in srgb, currentColor 12%, transparent), transparent 72%),
			radial-gradient(ellipse, transparent 48%, #000b),
			repeating-linear-gradient(#ffffff17 0 1px, transparent 1px 4px);
		color: #ffc267;
		font:
			1rem/1.55 ui-monospace,
			monospace;
		text-shadow: 0 0 0.45em color-mix(in srgb, currentColor 40%, transparent);
	}
	[data-profile='green'] {
		color: #8cff9c;
	}
	[data-profile='broadcast'] {
		color: #f6f6ff;
	}
	.crt-roll,
	button {
		display: none;
	}
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) and (forced-colors: none) {
		.crt-screen:has(.crt-roll) {
			overflow: clip;
		}
		/* Only the band moves. One pass starts above the glass and ends below it. */
		.crt-roll {
			display: block;
			position: absolute;
			inset: 0 0 auto;
			height: 20%;
			background: linear-gradient(transparent, #ffffff15, transparent);
			pointer-events: none;
			z-index: -1;
			animation: roll 8s linear infinite;
		}
		.paused {
			animation-play-state: paused;
		}
		button {
			display: block;
			min-height: 44px;
			width: min(22ch, 100%);
			margin: 1rem 0 0 auto;
			padding: 0.25rem 0.6rem;
			border: 1px solid;
			border-radius: 0.25rem;
			color: inherit;
			font: inherit;
			background: transparent;
			cursor: pointer;
		}
		button:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: 3px;
		}
	}
	@keyframes roll {
		from {
			transform: translateY(-100%);
		}
		to {
			transform: translateY(500%);
		}
	}
	@media (forced-colors: active) {
		.crt-screen {
			background: Canvas;
			color: CanvasText;
			text-shadow: none;
		}
	}
</style>
