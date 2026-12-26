<!--
  ============================================================
  LiquidGlassCard - Adaptive Transparency
  ============================================================

  🎯 WHAT IT DOES
  A premium glassmorphism card that reacts dynamically to the user's
  cursor. Instead of a static backdrop-filter, it simulates a liquid 
  glass lens that refracts and bends the background behind it based 
  on mouse movement.

  ✨ FEATURES
  • Adaptive 'lens' thickness tracking the pointer
  • Smooth WebGL-like refraction using pure CSS/SVG
  • Graceful degradation for prefers-reduced-motion

  📦 DEPENDENCIES
  None. Svelte 5 + inline SVG filters.
  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		seed?: number;
		class?: string;
		children: Snippet;
	}

	let { seed = Math.random(), class: className = '', children }: Props = $props();

	let cardEl: HTMLDivElement;
	let mouseX = $state(0.5);
	let mouseY = $state(0.5);
	let isHovered = $state(false);
	let reduceMotion = $state(false);

	onMount(() => {
		const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduceMotion = mediaQuery.matches;
		const handler = (e: MediaQueryListEvent) => { reduceMotion = e.matches; };
		mediaQuery.addEventListener('change', handler);
		return () => mediaQuery.removeEventListener('change', handler);
	});

	function handlePointerMove(e: PointerEvent) {
		if (reduceMotion || !cardEl) return;
		const rect = cardEl.getBoundingClientRect();
		// Calculate normalized coordinates (0 to 1)
		mouseX = (e.clientX - rect.left) / rect.width;
		mouseY = (e.clientY - rect.top) / rect.height;
	}
</script>

<div class="liquid-wrapper">
	<!-- Hidden SVG Filter for Lens Refraction -->
	<svg class="sr-only" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
		<defs>
			<filter id="liquid-glass-refraction" x="-20%" y="-20%" width="140%" height="140%">
				<!-- Removed dead fePointLight code -->
				<feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" {seed} result="noise" />
				<!-- Combine noise to create a "thick" glass distortion -->
				<feDisplacementMap in="SourceGraphic" in2="noise" scale={isHovered ? 25 : 5} xChannelSelector="R" yChannelSelector="G" result="displaced" />
				<feGaussianBlur in="displaced" stdDeviation="8" result="blurred" />
				<feComposite in="SourceGraphic" in2="blurred" operator="over" />
			</filter>
		</defs>
	</svg>

	<!-- role="presentation": pointer-only glow, pure decoration; the content inside keeps its own roles. -->
	<div
		bind:this={cardEl}
		class="liquid-card {className}"
		role="presentation"
		onpointerenter={() => isHovered = true}
		onpointerleave={() => { isHovered = false; mouseX = 0.5; mouseY = 0.5; }}
		onpointermove={handlePointerMove}
		style:--mx="{mouseX * 100}%"
		style:--my="{mouseY * 100}%"
	>
		<div class="liquid-surface" aria-hidden="true">
			<div class="glass-layer"></div>
		</div>
		<div class="card-content">
			{@render children()}
		</div>
	</div>
</div>

<style>
	.liquid-wrapper {
		position: relative;
		perspective: 1000px;
	}

	.liquid-card {
		position: relative;
		border-radius: 1.5rem;
		padding: 2rem;
		transition: transform 0.3s ease;
	}

	/* Theme the glass without changing the caller's content. */
	.liquid-surface {
		color-scheme: light dark;
		position: absolute;
		inset: 0;
		border-radius: inherit;
		overflow: hidden;
		pointer-events: none;

		border: 1px solid var(--lg-border, light-dark(rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.1)));
		background: var(--lg-bg, light-dark(rgba(255, 255, 255, 0.1), rgba(15, 23, 42, 0.4)));
		box-shadow: 0 25px 50px -12px var(--lg-shadow, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
	}

	:global([data-theme='light']) .liquid-surface { color-scheme: light; }
	:global([data-theme='dark']) .liquid-surface { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .liquid-surface { color-scheme: light; }

	/* The background pseudo-element that simulates the dynamic blur/light */
	.glass-layer {
		position: absolute;
		top: -50px; left: -50px; right: -50px; bottom: -50px;
		z-index: 0;
		/* Base static blur for fallback */
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		pointer-events: none;
	}

	/* Progressive Enhancement: use the SVG filter when hovered */
	.liquid-card:hover .glass-layer {
		/* Apply the SVG displacement map to the backdrop */
		backdrop-filter: url(#liquid-glass-refraction) blur(12px);
	}

	/* Dynamic specular highlight tracking the mouse */
	.liquid-surface::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background: radial-gradient(
			800px circle at var(--mx, 50%) var(--my, 50%), 
			var(--lg-highlight, light-dark(rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1))),
			transparent 40%
		);
		opacity: 0;
		transition: opacity 0.5s;
		pointer-events: none;
	}

	.liquid-card:hover .liquid-surface::before {
		opacity: 1;
	}

	.card-content {
		position: relative;
		z-index: 2;
	}

	.sr-only {
		position: absolute;
		width: 1px; height: 1px;
		padding: 0; margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
	}
</style>
