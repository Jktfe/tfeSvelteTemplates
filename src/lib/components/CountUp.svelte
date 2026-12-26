<!--
  CountUp — a number that counts up when you scroll to it. If the number
  changes later, it counts to the new one.

  Screen readers, search engines and copying only ever get the final number.
  With less motion, or without JavaScript, that's all anyone sees.

  No dependencies beyond Svelte 5.
  Start with <CountUp value={42857} />.
-->
<script lang="ts" module>
	export interface CountUpProps {
		/** The number to end on. */
		value: number;
		/** The number to start from. To count down, make it bigger than value. */
		from?: number;
		/** How long the count takes, in milliseconds. */
		duration?: number;
		/** How to write the number: { style: 'currency', currency: 'GBP' }, for example. Takes anything Intl.NumberFormat does. */
		format?: Intl.NumberFormatOptions;
		/** Whose commas and full stops to use. 'de-DE' writes 1.234,5. */
		locale?: string;
	}
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { quartOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';

	let { value, from = 0, duration = 1800, format, locale = 'en-GB' }: CountUpProps = $props();

	let counter: HTMLElement;
	/** Until the script has started. */
	let waiting = $state(true);
	/** Whether it's been scrolled to. */
	let started = $state(false);

	/** Counts smoothly to whatever it's told to. It starts on the final number, so that's there without JavaScript. */
	const count = new Tween(
		untrack(() => value),
		{ easing: quartOut }
	);

	/** Every number on the way has as many decimals as the final one, so the full stop stays put. */
	const decimals = $derived(new Intl.NumberFormat(locale, format).formatToParts(value).find((part) => part.type === 'fraction')?.value.length ?? 0);
	const writer = $derived(new Intl.NumberFormat(locale, { ...format, minimumFractionDigits: decimals, maximumFractionDigits: decimals }));

	const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	onMount(() => {
		const { top, bottom } = counter.getBoundingClientRect();
		const visible = getComputedStyle(counter).opacity === '1';
		waiting = false;

		// If this script was slow, people may be reading the number already, so leave it alone.
		if (lessMotion() || (visible && top < innerHeight && bottom > 0)) {
			started = true;
			return;
		}

		count.set(from, { duration: 0 });
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) return;
			started = true;
			observer.disconnect();
		});
		observer.observe(counter);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (started) count.set(value, { duration: lessMotion() ? 0 : untrack(() => duration) });
	});
</script>

<span bind:this={counter} class={['count-up', { waiting }]}>
	<!-- The final number is always here. While counting it's see-through, and keeps the space. -->
	<span class={{ 'see-through': count.current !== value }}>{writer.format(value)}</span>
	{#if count.current !== value}
		<span class="counting" aria-hidden="true">{writer.format(count.current)}</span>
	{/if}
</span>

<style>
	/* Both numbers share one space, so nothing around them moves as it counts up.
	   Counting down, the space shrinks when a digit goes. */
	.count-up {
		display: inline-grid;
		font-variant-numeric: tabular-nums; /* Every digit is as wide as the next. */
		white-space: nowrap;
	}

	.count-up > * {
		grid-area: 1 / 1;
	}

	.see-through {
		opacity: 0;
	}

	.counting {
		user-select: none;
		-webkit-user-select: none; /* Copying takes only the final number. */
	}

	/* Hide the final number until the script starts, so it doesn't flash up first.
	   If the script never starts, the number appears after two seconds. */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.waiting {
			animation: hide 2s steps(1);
		}
	}

	@keyframes hide {
		from,
		to {
			opacity: 0;
		}
	}
</style>
