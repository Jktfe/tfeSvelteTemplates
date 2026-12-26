<!-- SplitView gives two working areas adjustable space. Start with primary and secondary snippets. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	export type SplitViewOrientation = 'horizontal' | 'vertical';
	interface Props {
		/** The first area, which can fold away. */
		primary: Snippet;
		/** The area that takes the remaining space. */
		secondary: Snippet;
		/** Choose vertical for a top and bottom pair. */
		orientation?: SplitViewOrientation;
		/** The first area's percentage of the usable space, from 20 to 80. */
		primarySize?: number;
		/** Hide the first area without losing its size or contents. */
		collapsed?: boolean;
		/** Name the adjustable dimension, for example “Inbox width”. */
		ariaLabel?: string;
		class?: string;
	}
	let {
		primary,
		secondary,
		orientation = 'horizontal',
		primarySize = $bindable(40),
		collapsed = $bindable(false),
		ariaLabel = 'First pane size',
		class: extraClass = ''
	}: Props = $props();
	const size = $derived(Math.max(20, Math.min(80, Math.round(primarySize))));
	const vertical = $derived(orientation === 'vertical');

	// Browsers disagree on upright and right-to-left sliders. Follow the arrow on the key.
	function moveJoin(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const { key, currentTarget } = event;
		const [back, forward] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
		if (key !== back && key !== forward) return;
		event.preventDefault();
		const reversed = !vertical && getComputedStyle(currentTarget).direction === 'rtl';
		const step = (key === forward ? 1 : -1) * (reversed ? -1 : 1);
		primarySize = Math.max(20, Math.min(80, size + step));
	}
</script>

<div class={['split-container', extraClass]}>
	<div
		class={['split-view', { vertical, collapsed }]}
		style:--split-tracks={collapsed ? '44px 1fr' : size + 'fr 44px ' + (100 - size) + 'fr'}
	>
		<div class="pane-primary">{@render primary()}</div>
		<div class="splitter">
			<button
				type="button"
				aria-expanded={!collapsed}
				aria-label="First pane"
				onkeydown={(event) => event.repeat && event.key === 'Enter' && event.preventDefault()}
				onclick={() => (collapsed = !collapsed)}>{collapsed ? '+' : '−'}</button
			>
			{#if !collapsed}
				<input
					type="range"
					min="20"
					max="80"
					aria-label={ariaLabel}
					aria-valuetext={size + '%'}
					aria-orientation={orientation}
					value={size}
					onkeydown={moveJoin}
					oninput={(event) => (primarySize = event.currentTarget.valueAsNumber)}
				/>
				<span aria-hidden="true">{vertical ? '↕' : '↔'}</span>
			{/if}
		</div>
		<div class="pane-secondary">{@render secondary()}</div>
	</div>
</div>

<style>
	.split-container {
		container-type: inline-size;
		min-width: 0;
	}
	.splitter {
		display: none;
		outline: 1px solid transparent; /* Forced colours reveal the edges. */
		outline-offset: -1px;
		color-scheme: light dark;
		background: light-dark(#edf0f5, #272d38);
		color: light-dark(#25344b, #edf0f5);
	}
	:global([data-theme='light']) .splitter {
		color-scheme: light;
	}
	:global([data-theme='dark']) .splitter {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .splitter {
		color-scheme: light;
	}
	.pane-primary,
	.pane-secondary {
		min-width: 0;
		min-height: 0;
		background: var(--sv-bg, transparent);
	}
	/* Small containers and pages without JavaScript read like a normal document. */
	@media (scripting: enabled) {
		@container (min-width: 27rem) {
			.split-view {
				display: grid;
				position: relative;
				height: var(--split-height, 24rem);
				grid-template-columns: var(--split-tracks);
				grid-template-rows: 100%;
			}
			.split-view.vertical {
				grid-template-columns: 100%;
				grid-template-rows: var(--split-tracks);
			}
			.split-view.collapsed > .pane-primary {
				display: none;
			}
			.split-view > .pane-primary,
			.split-view > .pane-secondary {
				overflow: auto;
			}
			.split-view > .splitter {
				display: grid;
				place-items: center;
				font: 1.4rem system-ui;
			}
		}
	}
	button,
	span {
		grid-area: 1/1;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
	}
	button {
		align-self: start;
		position: relative;
		z-index: 1;
		cursor: pointer;
		background: transparent;
		color: inherit;
		font: inherit;
		border: 0;
	}
	.vertical > .splitter > button {
		align-self: center;
		justify-self: start;
	}
	span {
		pointer-events: none;
		border-radius: 50%;
	}
	button:focus-visible,
	input:focus-visible + span {
		outline: 2px solid currentColor;
		outline-offset: -4px;
	}
	/* Travel between 20% and 80% of the space left after the 44px handle.
    Only the thumb takes presses, so links in both panes still work. */
	input {
		position: absolute;
		appearance: none;
		margin: 0;
		padding: 0;
		border: 0;
		opacity: 0;
		pointer-events: none;
		--split-end: calc((100% - 44px) * 0.2);
		inline-size: calc(100% - 2 * var(--split-end));
		block-size: 44px;
		inset-inline-start: var(--split-end);
		inset-block-start: calc(50% - 22px);
	}
	.vertical > .splitter > input {
		writing-mode: vertical-lr;
		direction: ltr;
	}
	input::-webkit-slider-thumb {
		appearance: none;
		width: 44px;
		height: 44px;
		pointer-events: auto;
		cursor: ew-resize;
	}
	input::-moz-range-thumb {
		width: 44px;
		height: 44px;
		border: 0;
		pointer-events: auto;
		cursor: ew-resize;
	}
	.vertical > .splitter > input::-webkit-slider-thumb {
		cursor: ns-resize;
	}
	.vertical > .splitter > input::-moz-range-thumb {
		cursor: ns-resize;
	}
</style>
