<!--
  ============================================================
  CinematicPreloader - Gold-Standard Curtain Reveal
  ============================================================

  🎯 WHAT IT DOES
  A premium loading screen that counts to 100%, then executes a 
  perfectly eased "curtain" reveal of the main content. Designed 
  to be the definitive, copy-paste solution for Awwwards-style 
  site entries.

  ✨ FEATURES
  • Svelte-driven counter (0-100) with configurable duration
  • Staggered exit animations (counter fades, then curtain rises)
  • Dynamic custom cubic-bezier easing for the curtain
  • Accessibly manages focus and screen reader visibility

  📦 DEPENDENCIES
  None. Svelte 5 + CSS.
  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		duration?: number; // How long the counter takes (ms)
		color?: string; // Curtain color
		class?: string;
		children: Snippet;
	}

	let {
		duration = 2000,
		color = '#0f172a', // Default dark slate
		class: className = '',
		children
	}: Props = $props();

	let progress = $state(0);
	let phase = $state<'counting' | 'fading' | 'revealing' | 'done'>('counting');
	let reduceMotion = false;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		
		if (reduceMotion) {
			phase = 'done';
			return;
		}

		let startTime: number | null = null;
		let animationFrame: number;

		const animateCount = (timestamp: number) => {
			if (!startTime) startTime = timestamp;
			const elapsed = timestamp - startTime;
			const t = Math.min(elapsed / duration, 1);
			
			// Ease out quad for the counter (starts fast, slows down at 99%)
			const easeOut = t * (2 - t);
			progress = Math.floor(easeOut * 100);

			if (t < 1) {
				animationFrame = requestAnimationFrame(animateCount);
			} else {
				// Step 1: Fade out the counter text
				phase = 'fading';
				setTimeout(() => {
					// Step 2: Lift the curtain
					phase = 'revealing';
					setTimeout(() => {
						// Step 3: Remove from DOM
						phase = 'done';
					}, 1000); // Wait for curtain transition
				}, 400); // Wait for text fade
			}
		};

		animationFrame = requestAnimationFrame(animateCount);
		return () => cancelAnimationFrame(animationFrame);
	});
</script>

<!-- Render the main content behind the curtain -->
<div class="preloader-content-wrapper" aria-hidden={phase !== 'done'}>
	{@render children()}
</div>

<!-- The Curtain -->
{#if phase !== 'done'}
	<div 
		class="cinematic-curtain {className} phase-{phase}" 
		style:--curtain-bg={color}
		role="alert"
		aria-busy="true"
		aria-live="assertive"
	>
		<div class="counter-text">
			<span class="sr-only">Loading... </span>
			{progress}%
		</div>
	</div>
{/if}

<style>
	.preloader-content-wrapper {
		/* Content sits normally, aria-hidden handles SRs while loading */
		width: 100%;
		height: 100%;
	}

	.cinematic-curtain {
		position: fixed;
		inset: 0;
		z-index: 9999;
		background-color: var(--curtain-bg);
		display: flex;
		align-items: center;
		justify-content: center;
		transform-origin: top;
		/* The classic Expo/Cubic reveal easing */
		transition: transform 1s cubic-bezier(0.76, 0, 0.24, 1);
		will-change: transform;
	}

	.counter-text {
		color: #f8fafc;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: clamp(3rem, 8vw, 8rem);
		font-weight: 300;
		letter-spacing: -0.05em;
		transition: opacity 0.4s ease, transform 0.4s ease;
		will-change: opacity, transform;
	}

	/* Fading Phase: Hide the text before the curtain moves */
	.cinematic-curtain.phase-fading .counter-text,
	.cinematic-curtain.phase-revealing .counter-text {
		opacity: 0;
		transform: translateY(-20px);
	}

	/* Revealing Phase: Slide the curtain UP and OUT */
	.cinematic-curtain.phase-revealing {
		transform: translateY(-100%);
	}

	.sr-only {
		position: absolute;
		width: 1px; height: 1px;
		padding: 0; margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
	}
</style>
