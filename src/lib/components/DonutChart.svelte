<!--
  DonutChart — a ring of shares, and a list that says what each one is.

  The ring is the picture, and the list beside it is the chart.

  No dependencies beyond Svelte 5.
  Start with:
    <DonutChart data={[{ label: 'Under the sofa', value: 8, colour: '#7854d6' }]} centre="socks" />
-->
<script lang="ts" module>
	export interface DonutSlice {
		label: string;
		value: number;
		colour: string;
	}

	export interface DonutChartProps {
		data: DonutSlice[];
		/** What the chart shows. Screen readers say it. */
		ariaLabel?: string;
		/** A solid circle instead of a ring. */
		pie?: boolean;
		/** A word to go under the total in the middle of the ring, such as 'socks'. */
		centre?: string;
		/** Changes how numbers are written, such as (n) => '£' + n. */
		format?: (n: number) => string;
	}
</script>

<script lang="ts">
	let {
		data,
		ariaLabel,
		pie = false,
		centre = '',
		format = (n) => n.toLocaleString('en-GB', { maximumSignificantDigits: 12 })
	}: DonutChartProps = $props();

	/** The slice under the mouse, so its row and its wedge can light up together. */
	let lit = $state<number | null>(null);

	// Only numbers above zero can be a share of something.
	const sizes = $derived(data.map(({ value }) => (Number.isFinite(value) && value > 0 ? value : 0)));
	const total = $derived(sizes.reduce((sum, size) => sum + size, 0));

	// Whole percentages that add up to 100: round them all down, then give the
	// spare points to the ones that lost the most.
	const points = $derived.by(() => {
		const exact = sizes.map((size) => (total ? (size / total) * 100 : 0));
		const whole = exact.map(Math.floor);
		const spare = total ? 100 - whole.reduce((sum, n) => sum + n, 0) : 0;
		exact
			.map((n, i) => ({ i, lost: n - whole[i] }))
			.sort((a, b) => b.lost - a.lost)
			.slice(0, spare)
			.forEach(({ i }) => whole[i]++);
		return whole;
	});

	function share(i: number) {
		const { value } = data[i];
		if (!total || !Number.isFinite(value) || value < 0) return '—';
		return value > 0 && points[i] === 0 ? '<1%' : `${points[i]}%`;
	}

	// The ring is measured as 100 long, so a slice's length is its percentage.
	// A tiny slice is drawn a little bigger than it is, or nobody would see it.
	const wedges = $derived.by(() => {
		const drawn = sizes.map((size, i) => ({ i, length: (size / total) * 100 })).filter(({ i }) => sizes[i] > 0);
		const roomy = drawn.map(({ i, length }) => ({ i, length: Math.max(length, 2) }));
		const scale = 100 / roomy.reduce((sum, { length }) => sum + length, 0);
		const gap = drawn.length > 1 ? 0.6 : 0; // one slice is a whole ring
		let start = 0;
		return roomy.map(({ i, length }) => {
			const wedge = { i, start, length: length * scale - gap };
			start += length * scale;
			return wedge;
		});
	});

	$effect(() => {
		if (!import.meta.env.DEV) return;
		for (const { label, value } of data) {
			if (value < 0) console.warn(`DonutChart: "${label}" is below zero, so it has no slice.`);
		}
	});

	function point(event: PointerEvent) {
		const slice = (event.target as Element).closest<HTMLElement>('[data-slice]');
		lit = slice ? Number(slice.dataset.slice) : null;
	}
</script>

<figure
	class={['donut', { pie, pointing: lit !== null && sizes[lit] > 0 }]}
	aria-label={ariaLabel ?? (pie ? 'Pie chart' : 'Donut chart')}
	onpointerover={point}
	onpointerleave={() => (lit = null)}
>
	<div class="dial">
		<!-- The list says everything, so screen readers skip the drawing. -->
		<svg viewBox="0 0 42 42" aria-hidden="true">
			<circle class="track" cx="21" cy="21" r={pie ? 10.5 : 17.5} stroke-width={pie ? 21 : 7} />
			{#each wedges as { i, start, length } (i)}
				<circle
					class={['slice', { lit: lit === i }]}
					data-slice={i}
					cx="21"
					cy="21"
					r={pie ? 10.5 : 17.5}
					stroke={data[i].colour}
					stroke-width={pie ? 21 : 7}
					pathLength="100"
					stroke-dasharray="{length} {100 - length}"
					stroke-dashoffset={-start}
				/>
			{/each}
		</svg>
		{#if !pie}
			<div class="centre" style:--letters={Math.max(1, format(total).length)}>
				<strong>{format(total)}</strong>
				{#if centre}<span>{centre}</span>{/if}
			</div>
		{/if}
	</div>

	<ul role="list">
		{#each data as { label, value, colour }, i (i)}
			<li data-slice={i} class={{ lit: lit === i }}>
				<span class="swatch" style:background={colour}></span>
				<span class="name">{label}</span>
				<span class="value">{Number.isFinite(value) ? format(value) : '—'}</span>
				<span class="share">{share(i)}</span>
			</li>
		{/each}
	</ul>
</figure>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.donut {
		color-scheme: light dark;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 1.5rem;
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		background: var(--paper, light-dark(#ffffff, #18191c));
		color: var(--ink, light-dark(#1c1d22, #eceef4));
		text-align: left;
	}
	:global([data-theme='light']) .donut {
		color-scheme: light;
	}
	:global([data-theme='dark']) .donut {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .donut {
		color-scheme: light;
	}

	.dial {
		position: relative;
		width: min(var(--dial, 220px), 100%);
		aspect-ratio: 1;
		container-type: inline-size;
	}
	svg {
		display: block;
		width: 100%;
		rotate: -90deg; /* So the first slice starts at the top. */
	}
	circle {
		fill: none;
	}
	.track {
		stroke: var(--line, light-dark(#e7e8ee, #2b2d36));
	}

	.centre {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		margin: 0;
		line-height: 1.2;
		text-align: center;
		pointer-events: none;
	}
	.centre strong {
		/* Smaller for a longer number, so that it stays inside the hole. */
		font-size: min(14cqi, 100cqi / var(--letters));
	}
	.centre span {
		max-width: 56%;
		color: var(--quiet, light-dark(#5f636b, #a2a8b4));
		font-size: 0.8rem;
	}

	ul {
		flex: 1 1 13rem;
		max-width: 24rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto 3rem;
		align-items: baseline;
		gap: 0.6rem;
		padding: 0.4rem 0.5rem;
		border-radius: 0.5rem;
	}
	.swatch {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 0.2rem;
		forced-color-adjust: none; /* High-contrast mode would otherwise paint every square the same. */
	}
	.name {
		overflow-wrap: anywhere;
	}
	.value,
	.share {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.value {
		font-weight: 700;
	}
	.share {
		color: var(--quiet, light-dark(#5f636b, #a2a8b4));
	}

	/* Only for a mouse. After a tap it would stay lit, with nothing to say how to put it out. */
	@media (hover: hover) {
		.pointing .slice:not(.lit) {
			opacity: 0.35;
		}
		li.lit {
			background: color-mix(in srgb, currentColor 9%, transparent);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.slice {
			transition: opacity 0.15s;
		}
	}
</style>
