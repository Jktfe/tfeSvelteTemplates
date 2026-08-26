<!--
  ============================================================
  VELOCITY CURL
  ============================================================

  WHAT — a wrapper that lets content flex with scroll VELOCITY:
  fling the page and children subtly skew/bend, then settle back
  with a fast-attack / slow-release curve.

  WHY — pointer-proximity motion (Tilt3D, MagneticButton) is common;
  velocity-reactive deformation as a drop-in wrapper is not. It's a
  "feel" upgrade any scrollable page can adopt in one line.

  FEATURES
  • Asymmetric smoothing — fast attack (τ≈25ms), slow release (τ≈175ms)
    so trackpad jitter never reads as jitter
  • One CSS custom property (--velocity-curl) drives the bend — the
    visual itself is plain CSS transforms
  • Idle-off sampler — rAF runs only while |velocity| > ε or decaying
  • Two modes: skewY (classic) or rotateX perspective flex

  ACCESSIBILITY
  • prefers-reduced-motion → the sampler never starts; children render
    untouched (no transforms applied, ever)
  • Purely decorative — content order and semantics unchanged

  DEPENDENCIES — zero. rAF + CSS custom properties.

  PERFORMANCE
  • Single scroll listener (passive) + one rAF while active
  • dt clamped (1/240s..0.1s) so background-tab wakeups don't spike

  USAGE
  <VelocityCurl amount={2.5}>
    <article>…scrollable content…</article>
  </VelocityCurl>

  PROPS
  | Prop          | Type                   | Default        | Description |
  |---------------|------------------------|----------------|-------------|
  | amount        | number                 | 2              | Max bend (deg) |
  | mode          | 'skew' \| 'rotateX'    | 'skew'         | Bend style |
  | attack        | number                 | 0.025          | Attack τ (s) |
  | release       | number                 | 0.175          | Release τ (s) |
  | disabledBelow | number                 | 0.02           | Velocity epsilon |
  | class         | string                 | ''             | Extra classes |
  ============================================================
-->

<script lang="ts" module>
	/**
	 * Asymmetric attack/release sampler — exported for unit tests.
	 * Fast toward the target when rising, slow when falling; dt is clamped
	 * so a backgrounded tab waking up can't spike the value.
	 */
	export function createVelocitySampler(attack = 0.025, release = 0.175) {
		let previous: number | null = null;
		let activity = 0;
		return {
			/** Feed a scroll offset; returns smoothed 0..1 activity. */
			sample(scrollY: number, dtMs: number): number {
				const dt = Math.min(Math.max(dtMs / 1000, 1 / 240), 0.1);
				const velocity = previous == null ? 0 : Math.abs(scrollY - previous) / dt / 1000;
				previous = scrollY;
				const target = Math.min(1, velocity / 0.8); // 800px/s ⇒ ~full activity
				const tau = target > activity ? attack : release;
				const alpha = 1 - Math.exp(-dt / tau);
				activity += (target - activity) * alpha;
				return activity;
			},
			get value() {
				return activity;
			},
			reset() {
				previous = null;
				activity = 0;
			}
		};
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		amount?: number;
		mode?: 'skew' | 'rotateX';
		attack?: number;
		release?: number;
		disabledBelow?: number;
		class?: string;
		children?: import('svelte').Snippet;
	}

	let {
		amount = 2,
		mode = 'skew',
		attack = 0.025,
		release = 0.175,
		disabledBelow = 0.02,
		class: extraClass = '',
		children
	}: Props = $props();

	let wrapEl: HTMLDivElement | undefined = $state();

	onMount(() => {
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduceMotion || !wrapEl) return; // decorative-only: leave the DOM untouched

		const sampler = createVelocitySampler(attack, release);
		let rafId = 0;
		let lastTime = 0;
		let resting = true;

		const tick = (now: number) => {
			const dt = lastTime ? now - lastTime : 16.7;
			lastTime = now;
			const v = sampler.sample(window.scrollY, dt);
			const el = wrapEl;
			if (el) el.style.setProperty('--velocity-curl', (v * amount).toFixed(3));
			if (v > disabledBelow || Math.abs(sampler.value) > 0.001) {
				rafId = requestAnimationFrame(tick);
			} else {
				// settle to a clean zero and go idle
				if (el) el.style.setProperty('--velocity-curl', '0');
				resting = true;
				rafId = 0;
			}
		};

		const wake = () => {
			if (resting) {
				resting = false;
				lastTime = 0;
				rafId = requestAnimationFrame(tick);
			}
		};

		window.addEventListener('scroll', wake, { passive: true });
		return () => {
			window.removeEventListener('scroll', wake);
			cancelAnimationFrame(rafId);
		};
	});
</script>

<div class="velocity-curl velocity-curl-{mode} {extraClass}" bind:this={wrapEl}>
	{#if children}{@render children()}{/if}
</div>

<style>
	.velocity-curl {
		--velocity-curl: 0;
		/* transition-none: the sampler writes every frame while active */
		will-change: transform;
	}

	.velocity-curl-skew {
		transform: skewY(calc(var(--velocity-curl) * 1deg));
	}

	.velocity-curl-rotateX {
		transform: perspective(900px) rotateX(calc(var(--velocity-curl) * -1deg));
		transform-origin: 50% 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.velocity-curl {
			transform: none;
			will-change: auto;
		}
	}
</style>
