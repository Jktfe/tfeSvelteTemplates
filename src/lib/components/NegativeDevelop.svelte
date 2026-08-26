<!--
  ============================================================
  NegativeDevelop - Darkroom Image Reveal
  ============================================================

  🎯 WHAT IT DOES
  Images enter the viewport looking like inverted film negatives,
  then slowly 'develop' into their full-color positive state over a 
  few seconds, simulating a darkroom development process.

  ✨ FEATURES
  • IntersectionObserver triggers the development on scroll
  • Complex CSS filter transition (invert, contrast, blur, sepia)
  • Skeleton/placeholder state while loading
  • prefers-reduced-motion: loads instantly in full color

  📦 DEPENDENCIES
  None. Svelte 5 + CSS filters.
  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		src: string;
		alt: string;
		duration?: number; // Duration of the development process in ms
		threshold?: number; // Intersection threshold
		class?: string;
	}

	let {
		src,
		alt,
		duration = 2500,
		threshold = 0.2,
		class: className = ''
	}: Props = $props();

	let imageEl: HTMLImageElement;
	let state = $state<'loading' | 'negative' | 'developing' | 'developed'>('loading');
	let reduceMotion = false;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		
		if (reduceMotion) {
			state = 'developed';
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting && state === 'negative') {
					state = 'developing';
					// Wait for transition, then snap to fully developed
					setTimeout(() => {
						state = 'developed';
					}, duration);
					observer.disconnect();
				}
			},
			{ threshold }
		);

		if (imageEl) {
			observer.observe(imageEl);
		}

		return () => observer.disconnect();
	});

	function handleLoad() {
		if (state === 'loading') {
			state = reduceMotion ? 'developed' : 'negative';
		}
	}
</script>

<div class="negative-wrapper {className}" style="--dev-duration: {duration}ms">
	{#if state === 'loading'}
		<div class="placeholder" aria-hidden="true"></div>
	{/if}
	
	<img
		bind:this={imageEl}
		{src}
		{alt}
		onload={handleLoad}
		class="development-img state-{state}"
		loading="lazy"
	/>
</div>

<style>
	.negative-wrapper {
		position: relative;
		overflow: hidden;
		background: #111; /* Darkroom feel for loading/transparent images */
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.placeholder {
		position: absolute;
		inset: 0;
		background: linear-gradient(110deg, #1f2937 8%, #374151 18%, #1f2937 33%);
		background-size: 200% 100%;
		animation: pulse-skeleton 1.5s linear infinite;
	}

	@keyframes pulse-skeleton {
		0% { background-position: 200% 0; }
		100% { background-position: -200% 0; }
	}

	.development-img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0; /* Hidden while loading */
	}

	/* 
	  The Darkroom Sequence 
	  1. Negative: Image is loaded but waiting in viewport
	  2. Developing: Filters animate to standard
	  3. Developed: Native image (no filters for performance)
	*/

	.development-img.state-negative {
		opacity: 1;
		/* High contrast, inverted, slightly sepia and blurry for silver-halide feel */
		filter: invert(1) contrast(1.2) sepia(0.3) blur(2px) grayscale(0.5);
	}

	.development-img.state-developing {
		opacity: 1;
		/* Transition all filters back to normal */
		filter: invert(0) contrast(1) sepia(0) blur(0px) grayscale(0);
		transition: filter var(--dev-duration) cubic-bezier(0.25, 0.46, 0.45, 0.94);
	}

	.development-img.state-developed {
		opacity: 1;
		filter: none; /* Strip filters completely for render performance */
		transition: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.development-img {
			opacity: 1;
			filter: none;
			transition: none;
		}
		.placeholder {
			animation: none;
		}
	}
</style>
