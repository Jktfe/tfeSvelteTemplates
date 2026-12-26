<!--
  TickerTape — a board of prices, scores or news that rolls past for ever. When a
  value changes, it lights up.

  It stops while someone points at it, reaches a link on it, or presses the pause
  button. With less motion, it stands still and people can scroll it.

  No dependencies beyond Svelte 5.
  Start with <TickerTape items={[{ label: 'Biscuits', value: '3 left', change: -70 }]} />.
-->
<script lang="ts" module>
	export interface TickerItem {
		label: string;
		value?: string | number;
		/** How far it's gone up, or down if it's less than 0. It's shown as a percentage. */
		change?: number;
		href?: string;
	}

	export interface TickerTapeProps {
		items: TickerItem[];
		/** What the board is showing, for screen readers. */
		label?: string;
		/** How long one lap takes. */
		seconds?: number;
	}
</script>

<script lang="ts">
	let { items, label = 'Ticker', seconds = items.length * 4 }: TickerTapeProps = $props();

	let paused = $state(false);
</script>

<div class={['ticker', { paused }]} role="group" aria-label={label} style:--seconds="{seconds}s">
	<div class="window">
		<!-- The same list twice, end to end. When the first has rolled away, the second is exactly where it began. -->
		{@render list(false)}
		{@render list(true)}
	</div>
	<button type="button" aria-label="Pause" aria-pressed={paused} onclick={() => (paused = !paused)}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} /></svg>
	</button>
</div>

{#snippet list(copy: boolean)}
	<ul role="list" inert={copy} aria-hidden={copy || undefined}>
		{#each items as { label, value, change, href }, i (i)}
			<li>
				<svelte:element this={href ? 'a' : 'span'} {href}>
					{label}
					{#key value}<b>{value}</b>{/key}
					{#if change !== undefined}
						<span class={{ up: change > 0, down: change < 0 }}>
							<span class="spoken">{change > 0 ? 'up' : change < 0 ? 'down' : 'no change'}</span>
							<span aria-hidden="true">{change > 0 ? '▲' : change < 0 ? '▼' : '●'}</span>
							{Math.abs(change)}%
						</span>
					{/if}
				</svelte:element>
			</li>
		{/each}
	</ul>
{/snippet}

<style>
	/* A dark board, made of little lamps, whatever colour the page is. */
	.ticker {
		display: flex;
		background: radial-gradient(rgb(255 255 255 / 0.08) 1px, transparent 1.5px) 0 0 / 5px 5px #111210;
		color: #e7e5e4;
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.5;
	}

	.window {
		display: flex;
		flex: 1;
		min-width: 0;
		overflow: hidden;
	}

	/* Each list is at least as wide as the board, so a short one still fills it. */
	ul {
		display: flex;
		flex: none;
		justify-content: space-around;
		min-width: 100%;
		margin: 0;
		padding: 0.75em 0;
		list-style: none;
	}

	li {
		padding: 0 1.25em;
		white-space: nowrap;
	}

	a {
		color: inherit;
		text-underline-offset: 0.25em;
	}

	b {
		color: var(--ticker-value, #fbbf24);
	}

	.up {
		color: #4ade80;
	}
	.down {
		color: #fb7185;
	}

	button {
		flex: none;
		width: 3rem;
		padding: 0;
		border: 0;
		border-left: 1px solid #44403c;
		background: #111210;
		color: inherit;
		cursor: pointer;
	}

	svg {
		display: block;
		width: 1.125rem;
		margin: auto;
		fill: currentColor;
	}

	a:focus-visible,
	button:focus-visible {
		outline: 3px solid #fbbf24;
		outline-offset: -3px;
	}

	/* Only for screen readers. */
	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@media (prefers-reduced-motion: no-preference) {
		ul {
			animation: roll var(--seconds) linear infinite;
		}
		.paused ul,
		.window:has(:focus-visible) ul {
			animation-play-state: paused;
		}
		/* Only for a mouse. A tap counts as hovering until you tap somewhere else, so it would stop for good. */
		@media (hover: hover) {
			.window:hover ul {
				animation-play-state: paused;
			}
		}

		/* A changed value is drawn afresh, so this plays again. */
		b {
			display: inline-block;
			transform-origin: left; /* So it grows away from its label. */
			animation: light-up 1s ease-out;
		}
	}

	@keyframes roll {
		to {
			transform: translateX(-100%);
		}
	}

	@keyframes light-up {
		from {
			color: white;
			text-shadow: 0 0 0.5em white;
			transform: scale(1.12);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.window {
			overflow-x: auto;
		}
		ul[inert],
		button {
			display: none;
		}
	}
</style>
