<!--
  ============================================================
  ComicReader - Panel-by-Panel Camera Navigation
  ============================================================

  🎯 WHAT IT DOES
  An editorial storytelling component that acts like a dynamic "camera". 
  Instead of the user scrolling normally, clicking "Next" smoothly 
  pans, zooms, and frames the next designated "panel" within a large 
  canvas, mimicking the digital comic reading experience.

  ✨ FEATURES
  • Dynamic scale and translate transforms to frame specific panels
  • Svelte 5 Spring physics for smooth camera movement
  • Keyboard navigation (Space/Right Arrow to advance)
  • ARIA live regions for announcing the current panel

  📦 DEPENDENCIES
  svelte/motion (Spring)
  ============================================================
-->

<script lang="ts">
	import { Spring } from 'svelte/motion';
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		panels: { id: string; ariaLabel: string }[];
		class?: string;
		children: Snippet; // The large canvas containing the panels
	}

	let {
		panels = [],
		class: className = '',
		children
	}: Props = $props();

	let containerEl: HTMLDivElement;
	let currentPanelIndex = $state(0);
	
	// The camera state: x, y, and scale (zoom)
	let cameraX = $state(new Spring(0, { stiffness: 0.05, damping: 0.7 }));
	let cameraY = $state(new Spring(0, { stiffness: 0.05, damping: 0.7 }));
	let cameraScale = $state(new Spring(1, { stiffness: 0.05, damping: 0.7 }));

	let reduceMotion = false;

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduceMotion) {
			cameraX = new Spring(0, { stiffness: 1, damping: 1 });
			cameraY = new Spring(0, { stiffness: 1, damping: 1 });
			cameraScale = new Spring(1, { stiffness: 1, damping: 1 });
		}
		
		// Initial frame
		setTimeout(() => focusPanel(0), 100);
		window.addEventListener('resize', () => focusPanel(currentPanelIndex));
		return () => window.removeEventListener('resize', () => focusPanel(currentPanelIndex));
	});

	function focusPanel(index: number) {
		if (!containerEl || panels.length === 0) return;
		
		const panelId = panels[index].id;
		const targetEl = document.getElementById(panelId);
		if (!targetEl) return;

		const containerRect = containerEl.getBoundingClientRect();
		
		// We temporarily reset transforms to measure true offset
		const currentTx = cameraX.current;
		const currentTy = cameraY.current;
		const currentScale = cameraScale.current;
		
		// This is slightly complex in practice. The easiest way to get the local 
		// offset is properties like offsetLeft, assuming relative positioning.
		const targetLeft = targetEl.offsetLeft;
		const targetTop = targetEl.offsetTop;
		const targetWidth = targetEl.offsetWidth;
		const targetHeight = targetEl.offsetHeight;

		// Calculate scale to fit the panel in the container (with some padding)
		const padding = 40;
		const scaleX = (containerRect.width - padding * 2) / targetWidth;
		const scaleY = (containerRect.height - padding * 2) / targetHeight;
		const targetScale = Math.min(scaleX, scaleY, 2); // Cap zoom at 2x

		// Calculate translation to center the scaled panel
		const scaledTargetWidth = targetWidth * targetScale;
		const scaledTargetHeight = targetHeight * targetScale;
		
		const tx = (containerRect.width / 2) - (targetLeft * targetScale) - (scaledTargetWidth / 2);
		const ty = (containerRect.height / 2) - (targetTop * targetScale) - (scaledTargetHeight / 2);

		cameraX.set(tx);
		cameraY.set(ty);
		cameraScale.set(targetScale);
	}

	function nextPanel() {
		if (currentPanelIndex < panels.length - 1) {
			currentPanelIndex++;
			focusPanel(currentPanelIndex);
		}
	}

	function prevPanel() {
		if (currentPanelIndex > 0) {
			currentPanelIndex--;
			focusPanel(currentPanelIndex);
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight' || e.key === ' ') {
			e.preventDefault();
			nextPanel();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prevPanel();
		}
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div 
	class="comic-reader-viewport {className}"
	bind:this={containerEl}
	tabindex="0"
	onkeydown={handleKeydown}
	role="application"
	aria-label="Interactive Comic Reader"
>
	<!-- ARIA Live region for screen readers to announce the current panel -->
	<div class="sr-only" aria-live="polite">
		Reading panel {currentPanelIndex + 1} of {panels.length}: {panels[currentPanelIndex]?.ariaLabel || ''}
	</div>

	<!-- The Camera Canvas -->
	<div 
		class="camera-canvas"
		style:transform="translate({cameraX.current}px, {cameraY.current}px) scale({cameraScale.current})"
	>
		{@render children()}
	</div>
	
	<!-- UI Overlay for controls -->
	<div class="controls-overlay">
		<button 
			class="nav-btn prev" 
			onclick={prevPanel} 
			disabled={currentPanelIndex === 0}
			aria-label="Previous panel"
		>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
		</button>
		
		<div class="progress-indicator">
			{currentPanelIndex + 1} / {panels.length}
		</div>

		<button 
			class="nav-btn next" 
			onclick={nextPanel} 
			disabled={currentPanelIndex === panels.length - 1}
			aria-label="Next panel"
		>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
		</button>
	</div>
</div>

<style>
	.comic-reader-viewport {
		position: relative;
		width: 100%;
		height: 600px;
		background-color: #0f172a;
		border-radius: 1rem;
		overflow: hidden;
		box-shadow: inset 0 0 100px rgba(0,0,0,0.5);
	}

	.comic-reader-viewport:focus-visible {
		outline: 3px solid #3b82f6;
		outline-offset: -3px;
	}

	.camera-canvas {
		position: absolute;
		top: 0;
		left: 0;
		transform-origin: 0 0; /* Scaling is done from top-left, we calculate translation manually */
		/* The actual content inside will define the bounds */
		will-change: transform;
	}

	.controls-overlay {
		position: absolute;
		bottom: 1.5rem;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 1.5rem;
		background: rgba(15, 23, 42, 0.8);
		backdrop-filter: blur(8px);
		padding: 0.5rem 1rem;
		border-radius: 9999px;
		border: 1px solid rgba(255, 255, 255, 0.1);
	}

	.nav-btn {
		background: none;
		border: none;
		color: #f8fafc;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem;
		border-radius: 50%;
		transition: background 0.2s;
	}

	.nav-btn:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.nav-btn:not(:disabled):hover {
		background: rgba(255, 255, 255, 0.1);
	}

	.nav-btn svg {
		width: 20px;
		height: 20px;
	}

	.progress-indicator {
		color: #94a3b8;
		font-variant-numeric: tabular-nums;
		font-size: 0.875rem;
		font-weight: 500;
	}

	.sr-only {
		position: absolute;
		width: 1px; height: 1px;
		padding: 0; margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
	}
</style>
