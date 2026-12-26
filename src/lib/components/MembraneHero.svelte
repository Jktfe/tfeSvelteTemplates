<!-- A sheet that pushes back. Start with <MembraneHero><h1>Hello</h1></MembraneHero>. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	export interface MembraneHeroProps {
		/** Headings, links and other ordinary HTML above the sheet. */
		children: Snippet;
		/** A decorative shape revealed on a press. Keep it free of controls. */
		behind?: Snippet;
		/** The name printed on the button. */
		label?: string;
		/** Extra classes on the wrapper. */
		class?: string;
	}
	let {
		children,
		behind,
		label = 'Press here',
		class: extraClass = ''
	}: MembraneHeroProps = $props();
	let sheet: HTMLButtonElement;
	let area: HTMLSpanElement;
	let bulge: HTMLSpanElement;
	let presses = $state(0);
	let direction = 1;
	let ready = $state(false);
	let reduced: MediaQueryList;

	function release() {
		presses = 0;
		bulge.style.removeProperty('--mh-x');
		bulge.style.removeProperty('--mh-y');
	}

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)');
		ready = true;
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) release();
		});
		observer.observe(sheet);
		document.addEventListener('visibilitychange', release);
		reduced.addEventListener('change', release);
		return () => {
			observer.disconnect();
			document.removeEventListener('visibilitychange', release);
			reduced.removeEventListener('change', release);
		};
	});

	function place(event: MouseEvent, offset = 0) {
		const rect = area.getBoundingClientRect();
		// A keyboard press has no pointer coordinates. Aim for the middle.
		const centre = event.type === 'click' && event.detail === 0;
		const x = centre ? rect.width / 2 : event.clientX - rect.left;
		const y = centre ? rect.height / 2 : event.clientY - rect.top;
		// The highlight can follow the mouse to the edge. Keep the reply inside.
		const inset = offset ? 80 : 0;
		const inside = (p: number, size: number) => Math.min(size - inset, Math.max(inset, p));
		bulge.style.setProperty('--mh-x', `${inside(x + offset, rect.width) - rect.width / 2}px`);
		bulge.style.setProperty('--mh-y', `${inside(y, rect.height) - rect.height / 2}px`);
	}

	function press(event: MouseEvent) {
		if (reduced.matches && presses) return release();
		presses++;
		direction *= -1;
		place(event, direction * 16);
	}
</script>

<section class={['mh-root', extraClass]}>
	<div class="mh-copy">{@render children()}</div>
	<button
		class="mh-sheet"
		type="button"
		bind:this={sheet}
		disabled={!ready}
		onpointermove={(e) => {
			if (ready && e.pointerType === 'mouse' && !reduced.matches && !presses) place(e);
		}}
		onpointerleave={() => {
			if (!presses) release();
		}}
		onpointercancel={release}
		onkeydown={(event) => {
			if (event.key === 'Enter' && event.repeat) event.preventDefault();
		}}
		onclick={press}
	>
		<span class="mh-area" bind:this={area} aria-hidden="true">
			<span class="mh-bulge" bind:this={bulge}>
				{#key presses}
					<span
						class={['mh-skin', { 'mh-pushed': presses > 0 }]}
						onanimationend={(e) => {
							if (e.target === e.currentTarget) presses = 0;
						}}
					>
						{#if presses}<span>{@render behind?.()}</span>{/if}
					</span>
				{/key}
			</span>
		</span>
		<span class="mh-label">{label}</span>
	</button>
</section>

<style>
	.mh-root {
		color-scheme: dark;
		background: #092e35;
		color: #fff8dd;
		border-radius: 1.25rem;
		overflow-wrap: anywhere;
		text-align: center;
		width: 100%;
		min-width: 0;
		container-type: inline-size;
	}
	.mh-copy {
		padding: clamp(1rem, 6%, 3rem);
	}
	.mh-sheet {
		display: flex;
		justify-content: center;
		flex-direction: column;
		align-items: center;
		position: relative;
		overflow: clip;
		isolation: isolate;
		cursor: pointer;
		width: 100%;

		font: inherit;
		color: inherit;
		padding: 0 0 1rem;
		border: 0;
		border-radius: 0 0 1.25rem 1.25rem;
		background:
			radial-gradient(ellipse at 50% 0%, transparent 20%, #01182691),
			linear-gradient(120deg, #147c7d, #309b8a 40%, #096a70);
	}
	.mh-sheet:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -6px;
	}
	.mh-sheet:disabled .mh-label {
		visibility: hidden;
	}
	.mh-area {
		position: relative;
		pointer-events: none;
		width: 100%;
		height: 240px;
		height: clamp(180px, 34cqi, 300px);
		overflow: clip;
		isolation: isolate;
		mask-image: linear-gradient(black 86%, transparent);
		--mh-paper:
			radial-gradient(circle, #ffd882 2px, transparent 3px),
			radial-gradient(ellipse at 50% 100%, transparent 63%, #ffda8255 64% 66%, transparent 67%),
			radial-gradient(ellipse at 50% 0%, transparent 63%, #ffda8255 64% 66%, transparent 67%);
	}
	.mh-area::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -2;
		background-image: var(--mh-paper);
		background-size: 48px 64px;
		background-position:
			center,
			center,
			calc(50% + 24px) center;
	}
	.mh-label {
		max-width: 100%;
		box-sizing: border-box;
		pointer-events: none;
		background: #092e35;
		padding: 0.6em 1em;
		border-radius: 2em;
	}
	.mh-bulge {
		position: absolute;
		top: 50%;
		left: 50%;
		--mh-x: 0px;
		--mh-y: 0px;
		translate: var(--mh-x) var(--mh-y);
		pointer-events: none;
		z-index: -1;
		width: 160px;
		height: 160px;
		margin: -80px;
	}
	.mh-skin {
		font-size: min(4rem, 64px);
		line-height: 1;
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		position: relative;
		isolation: isolate;
	}
	/* Enlarge the same patch of wallpaper. Offset the print against the
    pointer so each dot stays on its own part of the sheet. */
	.mh-skin::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		scale: 1.23;
		--mh-left: calc(50% - var(--mh-x));
		--mh-top: calc(50% - var(--mh-y));
		background-color: #227e77;
		background-image:
			radial-gradient(
				circle at 40% 32%,
				#fffacc55,
				transparent 33%,
				#001b3655 49%,
				transparent 65%
			),
			var(--mh-paper);
		background-position:
			center,
			var(--mh-left) var(--mh-top),
			var(--mh-left) var(--mh-top),
			calc(var(--mh-left) + 24px) var(--mh-top);
		background-size:
			cover,
			48px 64px,
			48px 64px,
			48px 64px;
		mask-image: radial-gradient(closest-side, black 46%, transparent);
	}
	.mh-pushed {
		scale: 1.35;
	}
	@media (prefers-reduced-motion: no-preference) {
		.mh-skin {
			transition: scale 0.12s ease-out;
		}
		.mh-sheet:active .mh-skin {
			scale: 0.55;
		}
		.mh-pushed {
			animation: push 1.15s ease-out;
			animation-timing-function: linear(0, 1.2 45%, 0.94 72%, 1);
		}
		.mh-pushed > span {
			animation: appear 1.15s ease-out;
		}
		@keyframes appear {
			0%,
			100% {
				opacity: 0;
			}
			25%,
			75% {
				opacity: 1;
			}
		}
		@keyframes push {
			0% {
				scale: 0.55;
			}
			35%,
			70% {
				scale: 1.35;
			}
			100% {
				scale: 1;
			}
		}
	}
	@media (forced-colors: active) {
		.mh-sheet {
			border: 1px solid;
		}
		.mh-skin {
			outline: 2px solid currentColor;
		}
	}
</style>
