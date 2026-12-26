<!--
  Countdown — a flip clock that counts down to a moment, and then shows
  whatever you put inside it.

  Choose the units you want, and the biggest one holds everything above it: two
  days away is 48 hours if you leave out the days. With less motion, the numbers
  change without flipping.

  No dependencies beyond Svelte 5.
  Start with:
    <Countdown to="2030-01-01T00:00">Happy New Year!</Countdown>
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	const sizes = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
	export type CountdownUnit = keyof typeof sizes;

	export interface CountdownProps {
		/** The moment to count down to. */
		to: Date | number | string;
		/** Which units to show, biggest first. */
		units?: CountdownUnit[];
		/** What to show when the time comes. Without it, the clock stays at zero. */
		children?: Snippet;
		/** Called when the time comes. */
		ondone?: () => void;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';

	let { to, units = ['days', 'hours', 'minutes', 'seconds'], children, ondone }: CountdownProps = $props();

	let now = $state(Date.now());
	const left = $derived(Math.max(0, Math.ceil((new Date(to).getTime() - now) / 1000)));
	const done = $derived(left === 0);

	const cards = $derived(
		units.map((unit, i) => {
			// A card starts again when the one before it changes, so seconds go from 0 to 59. The first card never does.
			const most = i ? sizes[units[i - 1]] / sizes[unit] : Infinity;
			const value = Math.floor(left / sizes[unit]) % most;
			return { unit, value, before: (value + 1) % most };
		})
	);

	// A new moment needs a fresh look at the clock, before anything is drawn. Otherwise, 10 seconds can start at 11.
	$effect.pre(() => {
		void to;
		now = Date.now();
	});

	// This looks at the real time instead of counting ticks, so it's still right after the laptop has been asleep.
	$effect(() => {
		if (done) return untrack(() => ondone?.());
		const timer = setInterval(() => (now = Date.now()), 100);
		return () => clearInterval(timer);
	});

	const digits = (value: number) => String(value).padStart(2, '0');
</script>

{#if !done || !children}
	<div class="countdown" role="timer">
		{#each cards as { unit, value, before } (unit)}
			<div>
				<span class="spoken">{value}</span>
				<!-- A new number gets a new card, so its flip plays from the start. -->
				{#key value}
					<span class="tfe-countdown-card" aria-hidden="true">
						{digits(value)}
						<span class="flap old bottom">{digits(before)}</span>
						<span class="flap old top">{digits(before)}</span>
						<span class="flap new bottom">{digits(value)}</span>
					</span>
				{/key}
				{value === 1 ? unit.slice(0, -1) : unit}
			</div>
		{/each}
	</div>
{/if}
<!-- This is always on the page, so screen readers notice when something appears in it. -->
<div role="status">{#if done}{@render children?.()}{/if}</div>

<style>
	.countdown {
		position: relative; /* Keeps the hidden numbers in here, even inside something that scrolls. */
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		font-size: 0.875rem;
		text-align: center;
	}

	.tfe-countdown-card {
		display: block;
		position: relative;
		perspective: 5em;
		margin-bottom: 0.15em;
		font-size: var(--countdown-size, min(3.5rem, 11vw)); /* So all four fit across a phone. */
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
	}

	.tfe-countdown-card,
	.flap {
		padding: 0 0.2em;
		border-radius: 0.12em;
		/* The dark line is the hinge. */
		background: linear-gradient(transparent 49%, #0009 49% 51%, transparent 51%) var(--countdown-card, #3f3f46);
		color: var(--countdown-digits, #fafafa);
	}

	/* The flaps lie on top of the card, and only show while it flips. */
	.flap {
		position: absolute;
		inset: 0;
		visibility: hidden;
	}
	.top {
		clip-path: inset(0 0 50%);
	}
	.bottom {
		clip-path: inset(50% 0 0);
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
		/* The top of the old number falls, then the bottom of the new one lands on the bottom of the old one. */
		.old.bottom {
			animation: stay 0.5s;
		}
		.old.top {
			animation: fall 0.25s ease-in;
		}
		.new.bottom {
			animation: land 0.25s 0.25s ease-out backwards;
		}
	}

	@keyframes stay {
		from,
		to {
			visibility: visible;
		}
	}

	@keyframes fall {
		from {
			visibility: visible;
		}
		to {
			visibility: visible;
			transform: rotateX(-90deg);
		}
	}

	@keyframes land {
		from {
			visibility: visible;
			transform: rotateX(90deg);
		}
		to {
			visibility: visible;
		}
	}
</style>
