<!--
  SwishButton — a button with a small dot in it. Point at it, and the dot grows
  until it fills the button, and an arrow slides in.

  Add href="/somewhere" to make it a link. Anything else you add, such as
  onclick, type or disabled, goes straight on to the button.

  With less motion, it changes at once. On a touch screen, it fills as you press.

  To change the colours, set --swish-accent and --swish-on-accent.

  No dependencies beyond Svelte 5.
  Start with <SwishButton text="Get started" onclick={start} />.
-->
<script lang="ts" module>
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	export type SwishButtonProps = { text: string } & HTMLButtonAttributes & Pick<HTMLAnchorAttributes, 'href' | 'target' | 'rel'>;
</script>

<script lang="ts">
	let { text, class: className, ...rest }: SwishButtonProps = $props();
</script>

<svelte:element this={rest.href ? 'a' : 'button'} type={rest.href ? undefined : 'button'} {...rest} class={['swish', className]}>
	{text}
	<!-- The same words again, on the colour. Screen readers only need them once. -->
	<span class="fill" aria-hidden="true">
		{text}
		<svg viewBox="0 0 24 24"><path d="M4 12h16M13 5l7 7-7 7" /></svg>
	</span>
</svelte:element>

<style>
	.swish {
		color-scheme: light dark;
		--accent: var(--swish-accent, light-dark(#2563eb, #7dd3fc));
		position: relative;
		display: inline-block;
		box-sizing: border-box;
		max-width: 100%;
		overflow: hidden;
		padding: 0.75em 2.75em; /* Room for the dot on the left, and the arrow on the right. */
		border: 1px solid light-dark(#cbd5e1, #52525b);
		border-radius: 2em;
		background: light-dark(white, #18191c);
		color: light-dark(#0f172a, #f1f5f9);
		font: inherit;
		font-weight: 600;
		line-height: 1.25;
		text-align: center;
		overflow-wrap: anywhere; /* A very long word wraps, so it isn't cut off. */
		text-decoration: none;
		cursor: pointer;
	}

	:global([data-theme='light']) .swish {
		color-scheme: light;
	}
	:global([data-theme='dark']) .swish {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .swish {
		color-scheme: light;
	}

	/*
	 * This covers the whole button, but it's cut down to a small circle: the dot.
	 * Its words sit exactly on top of the plain ones, so each letter changes colour as the edge goes by.
	 */
	.fill {
		position: absolute;
		inset: 0;
		display: grid;
		align-content: center;
		padding: inherit;
		background: var(--accent);
		color: var(--swish-on-accent, light-dark(white, #0f172a));
		clip-path: circle(0.3em at 1.4em 50%);
	}

	svg {
		position: absolute;
		top: calc(50% - 0.625em);
		right: 1em;
		width: 1.25em;
		transform: translateX(-1.5em);
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Let the circle grow until it reaches every corner. */
	.swish:is(:focus-visible, :active):not(:disabled) .fill {
		clip-path: circle(150% at 1.4em 50%);
	}
	.swish:is(:focus-visible, :active):not(:disabled) svg {
		transform: none;
	}

	/* Only where there's a real pointer. On a touch screen, :hover would stick after a tap. */
	@media (hover: hover) {
		.swish:hover:not(:disabled) .fill {
			clip-path: circle(150% at 1.4em 50%);
		}
		.swish:hover:not(:disabled) svg {
			transform: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: clip-path 0.5s ease-in-out;
		}
		svg {
			transition: transform 0.6s cubic-bezier(0.3, 0, 0.2, 1.4);
		}
	}

	.swish:focus-visible {
		outline: 3px solid var(--accent);
		outline-offset: 3px;
	}

	.swish:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}
</style>
