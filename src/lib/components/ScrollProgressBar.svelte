<!--
  ScrollProgressBar — a thin bar that fills as you read down the page.
  Put it once in a page or layout. It can also follow a scrolling box.

  CSS does the work: animation-timeline ties the bar to the scrollbar, so it
  moves exactly with the page and no JavaScript runs as you scroll.
  Older browsers use the few lines of script below instead.

  Screen readers skip it, because they already tell people where they are.

  No dependencies beyond Svelte 5.
  Start with <ScrollProgressBar />.
-->
<script lang="ts" module>
	export interface ScrollProgressBarProps {
		/** "page" follows the whole page. "box" follows the scrolling box you put the bar in. */
		follow?: 'page' | 'box';
		/** Which edge the bar sits on. In a box, put the bar first for "top" and last for "bottom". */
		position?: 'top' | 'bottom';
		/** Any CSS colour or gradient. A gradient is uncovered as you scroll. */
		color?: string;
		/** Thickness, as any CSS length. */
		height?: string;
	}
</script>

<script lang="ts">
	let { follow = 'page', position = 'top', color = '#6366f1', height = '4px' }: ScrollProgressBarProps = $props();

	let bar: HTMLElement;

	// Only for browsers that can't tie an animation to scrolling.
	$effect(() => {
		if (CSS.supports('animation-timeline: scroll()')) return;
		const scroller = follow === 'page' ? document.documentElement : bar.parentElement!;

		function update() {
			const distance = scroller.scrollHeight - scroller.clientHeight;
			bar.style.setProperty('--progress', String(distance > 0 ? scroller.scrollTop / distance : 0));
		}

		// "capture" hears every scroll on the page, including inside boxes.
		window.addEventListener('scroll', update, { capture: true, passive: true });
		window.addEventListener('resize', update);
		// Runs once now, then whenever the space or anything in it changes size.
		const watcher = new ResizeObserver(update);
		for (const el of [scroller, ...scroller.children]) watcher.observe(el, { box: 'border-box' });

		return () => {
			window.removeEventListener('scroll', update, { capture: true });
			window.removeEventListener('resize', update);
			watcher.disconnect();
		};
	});
</script>

<div
	bind:this={bar}
	class={['bar', follow, position]}
	aria-hidden="true"
	style:--fill={color}
	style:--height={height}
></div>

<style>
	.bar {
		z-index: 9999;
		height: var(--height);
		background: var(--fill);
		pointer-events: none;
		/* The bar is always full width. This hides the part you haven't reached yet. */
		clip-path: inset(0 calc(100% - var(--progress, 0) * 100%) 0 0 round 0 99px 99px 0);
	}

	.page {
		position: fixed;
		inset-inline: 0;
	}

	.box {
		position: sticky;
		left: 0;
		flex-shrink: 0; /* Keeps its thickness if the box is a flex column. */
	}

	.top {
		top: 0;
	}

	.bottom {
		bottom: 0;
	}

	/* Lies over the box's words instead of pushing them along. */
	.box.top {
		margin-bottom: calc(-1 * var(--height));
	}

	.box.bottom {
		margin-top: calc(-1 * var(--height));
	}

	/* Fills from the right on pages that read from right to left. */
	.bar:dir(rtl) {
		scale: -1 1;
	}

	@supports (animation-timeline: scroll()) {
		.bar {
			animation: fill linear both;
			animation-timeline: scroll(root);
		}

		.box {
			animation-timeline: scroll(nearest);
		}
	}

	@keyframes fill {
		from {
			clip-path: inset(0 100% 0 0 round 0 99px 99px 0);
		}
		to {
			clip-path: inset(0 0 0 0 round 0 99px 99px 0);
		}
	}

	@media print {
		.bar {
			display: none;
		}
	}
</style>
