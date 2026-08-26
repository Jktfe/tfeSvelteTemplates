<!--
  ============================================================
  TactileButton - Mechanical Physics Button
  ============================================================

  🎯 WHAT IT DOES
  A highly interactive button that simulates real physical/mechanical
  resistance using Svelte springs. Features dynamic depth, 3D shadow 
  casting, and an SVG displacement shockwave on click.

  ✨ FEATURES
  • Svelte 5 reactive spring physics for squishy, tactile motion
  • Dynamic 3D depth based on spring compression
  • SVG displacement map filter for a rippling text "shockwave"
  • Accessible roles and keyboard focus states

  📦 DEPENDENCIES
  svelte/motion (Spring)

  ============================================================
-->

<script lang="ts">
	import { Spring } from 'svelte/motion';
	import { onMount, onDestroy } from 'svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		onclick?: (e: MouseEvent | KeyboardEvent) => void;
		disabled?: boolean;
		class?: string;
		children: Snippet;
	}

	let {
		onclick,
		disabled = false,
		class: className = '',
		children
	}: Props = $props();

	// Physical spring representing the button's "depth" (z-axis compression)
	let compression = $state(new Spring(0, {
		stiffness: 0.15,
		damping: 0.4
	}));

	let shockwave = $state(new Spring(0, {
		stiffness: 0.05,
		damping: 0.8
	}));

	let reduceMotion = $state(false);
	let timeoutId: ReturnType<typeof setTimeout>;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduceMotion) {
			compression = new Spring(0, { stiffness: 1, damping: 1 });
			shockwave = new Spring(0, { stiffness: 1, damping: 1 });
		}
	});

	onDestroy(() => {
		if (timeoutId) clearTimeout(timeoutId);
	});

	function handlePointerDown() {
		if (disabled) return;
		compression.set(1);
	}

	function handlePointerUp(e: MouseEvent) {
		if (disabled) return;
		compression.set(0);
		// Trigger the shockwave ripple
		if (!reduceMotion) {
			shockwave.set(1, { hard: true });
			if (timeoutId) clearTimeout(timeoutId);
			timeoutId = setTimeout(() => shockwave.set(0), 50);
		}
		
		if (onclick) onclick(e);
	}

	function handlePointerLeave() {
		if (disabled) return;
		compression.set(0);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (disabled) return;
		if (e.key === 'Enter' || e.key === ' ') {
			compression.set(1);
			if (timeoutId) clearTimeout(timeoutId);
			timeoutId = setTimeout(() => {
				compression.set(0);
				if (!reduceMotion) {
					shockwave.set(1, { hard: true });
					timeoutId = setTimeout(() => shockwave.set(0), 50);
				}
				if (onclick) onclick(e);
			}, 100);
		}
	}
</script>

<div class="tactile-wrapper {className}">
	<svg class="sr-only" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
		<defs>
			<filter id="shockwave">
				<feTurbulence 
					type="fractalNoise" 
					baseFrequency={shockwave.current * 0.15} 
					numOctaves="1" 
					result="noise"
				/>
				<feDisplacementMap 
					in="SourceGraphic" 
					in2="noise" 
					scale={shockwave.current * 15} 
					xChannelSelector="R" 
					yChannelSelector="G" 
				/>
			</filter>
		</defs>
	</svg>

	<button
		{disabled}
		aria-disabled={disabled}
		class="tactile-btn"
		style:--compression={compression.current}
		onpointerdown={handlePointerDown}
		onpointerup={handlePointerUp}
		onpointerleave={handlePointerLeave}
		onkeydown={handleKeyDown}
	>
		<div class="btn-front" style:filter={shockwave.current > 0.01 ? 'url(#shockwave)' : 'none'}>
			{@render children()}
		</div>
		<div class="btn-shadow"></div>
	</button>
</div>

<style>
	.tactile-wrapper {
		display: inline-block;
		position: relative;
	}

	.tactile-btn {
		--tb-bg: #10b981;
		--tb-fg: white;
		--tb-shadow: #047857;
		--tb-focus: #3b82f6;

		position: relative;
		appearance: none;
		border: none;
		background: transparent;
		padding: 0;
		cursor: pointer;
		outline: none;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
	}

	@media (prefers-color-scheme: dark) {
		.tactile-btn {
			--tb-bg: #059669;
			--tb-shadow: #064e3b;
			--tb-focus: #60a5fa;
		}
	}

	.tactile-btn:disabled, .tactile-btn[aria-disabled="true"] {
		cursor: not-allowed;
		opacity: 0.6;
	}

	.tactile-btn:focus-visible .btn-front {
		outline: 3px solid var(--tb-focus);
		outline-offset: 4px;
	}

	.btn-front {
		position: relative;
		z-index: 2;
		background-color: var(--tb-bg);
		color: var(--tb-fg);
		font-weight: 600;
		font-size: 1rem;
		padding: 0.75rem 1.5rem;
		border-radius: 0.75rem;
		transform: translateY(calc(var(--compression) * 6px));
		will-change: transform, filter;
		box-shadow: inset 0 2px 0 rgba(255,255,255,0.2), inset 0 -2px 0 rgba(0,0,0,0.1);
	}

	.btn-shadow {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		z-index: 1;
		background-color: var(--tb-shadow);
		border-radius: 0.75rem;
		transform: translateY(6px);
		box-shadow: 0 calc(8px - (var(--compression) * 8px)) 15px -3px rgba(0, 0, 0, 0.3);
		will-change: box-shadow;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border-width: 0;
	}
</style>
