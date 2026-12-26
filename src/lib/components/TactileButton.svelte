<!-- The browser handles activation. CSS presses the face down and SVG ripples the label. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		onclick?: (event: MouseEvent) => void;
		disabled?: boolean;
		class?: string;
		children: Snippet;
	}

	let { onclick, disabled = false, class: className = '', children }: Props = $props();

	// Each button needs its own filter so a click only ripples that button.
	const id = $props.id();
	const filterId = 'shockwave-' + id;
	let ripple: SVGAnimateElement;

	function activate(event: MouseEvent) {
		if (disabled) return;
		onclick?.(event);
		ripple?.beginElement?.();
	}
</script>

<span class="tactile-wrapper {className}">
	<svg width="0" height="0" aria-hidden="true" style="position: absolute">
		<filter id={filterId}>
			<feTurbulence type="fractalNoise" baseFrequency="0.12" result="noise" />
			<feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G">
				<animate bind:this={ripple} attributeName="scale" begin="indefinite" values="0;15;4;0" dur="280ms" />
			</feDisplacementMap>
		</filter>
	</svg>

	<button type="button" {disabled} onclick={activate} style:--ripple={`url(#${filterId})`}>
		<span class="btn-front">{@render children()}</span>
	</button>
</span>

<style>
	.tactile-wrapper {
		display: inline-block;
	}

	button {
		appearance: none;
		border: none;
		padding: 0;
		border-radius: 0.75rem;
		background: #064e3b;
		color: white;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		box-shadow: 0 8px 15px -3px rgb(0 0 0 / 30%);
	}

	button:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	button:focus-visible {
		outline: 3px solid #3b82f6;
		outline-offset: 4px;
	}

	.btn-front {
		display: block;
		padding: 0.75rem 1.5rem;
		border-radius: inherit;
		background: #047857;
		box-shadow: inset 0 2px rgb(255 255 255 / 20%);
		/* Lift the face to expose the dark base underneath. */
		transform: translateY(-6px);
	}

	@media (prefers-reduced-motion: no-preference) {
		.btn-front {
			filter: var(--ripple);
			transition: transform 240ms cubic-bezier(0.2, 1.6, 0.4, 1);
		}

		button:enabled:active .btn-front {
			transform: translateY(0);
			transition-duration: 60ms;
		}
	}
</style>
