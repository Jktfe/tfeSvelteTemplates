<!--
  BarChart — compares numbers, with bars side by side or stacked.

  Name your series, then give each category a value for each name:

    series      [{ name: 'Pickle', colour: '#0d9488' }, …]
    categories  [{ label: 'Mon', values: { Pickle: 3, Toast: 5 } }, …]

  Each bar is a <div>, and its height is a percentage. CSS does the rest, so it works without JavaScript.

  Hover over a column, tap it, or reach it with Tab to see its full name and numbers. Nothing to install.
-->
<script lang="ts" module>
	export interface BarSeries {
		name: string;
		/** Any CSS colour. */
		colour: string;
	}

	export interface BarCategory {
		label: string;
		/** A number for each series, by name. Leave one out if you don't have it. */
		values: Record<string, number | null>;
	}

	export interface BarChartProps {
		categories: BarCategory[];
		series: BarSeries[];
		/** What the chart shows. Screen readers say it. */
		ariaLabel?: string;
		/** Piles the bars up, to compare totals. */
		stacked?: boolean;
		/** How tall the space for the bars is, in pixels. */
		height?: number;
		/** Changes how numbers are written, such as (n) => '£' + n. */
		format?: (n: number) => string;
	}
</script>

<script lang="ts">
	let {
		categories,
		series,
		ariaLabel = 'Bar chart',
		stacked = false,
		height = 260,
		format = (n) => n.toLocaleString('en-GB', { maximumSignificantDigits: 12 })
	}: BarChartProps = $props();

	const columns = $derived(
		categories.map(({ label, values }) => {
			const bars = series.map(({ name, colour }) => {
				const value = Number.isFinite(values[name]) ? values[name] : null;
				return { name, colour, value, text: value === null ? '—' : format(value) };
			});
			// A stack can only go up, so minus numbers stay in the table.
			const drawn = bars.filter(({ value }) => value !== null && !(stacked && value < 0));
			const total = drawn.reduce((sum, { value }) => sum + value!, 0);
			return { label, bars, drawn, total };
		})
	);

	// The longest number decides whether they all fit, so we never show only some of them.
	const longest = $derived(
		columns.flatMap(({ drawn }) => drawn.map(({ text }) => text)).reduce((a, b) => (b.length > a.length ? b : a), '')
	);

	// About five lines, on round numbers: steps of 1, 2 or 5, then 10, 20 or 50, and so on.
	const ticks = $derived.by(() => {
		const ends = columns.flatMap(({ drawn, total }) => (stacked ? total : drawn.map(({ value }) => value!)));
		const low = Math.min(0, ...ends);
		const high = Math.max(0, ...ends) || (low ? 0 : 1);
		const rough = (high - low) / 5;
		const unit = 10 ** Math.floor(Math.log10(rough));
		const step = unit * ([1, 2, 5].find((n) => n * unit >= rough) ?? 10);
		const first = Math.floor(low / step);
		const count = Math.ceil(high / step) - first + 1;
		return Array.from({ length: count }, (_, i) => Number(((first + i) * step).toPrecision(12)));
	});

	const range = $derived(ticks[ticks.length - 1] - ticks[0]);
	const percent = (value: number) => (Math.abs(value) / range) * 100 + '%';

	$effect(() => {
		if (!import.meta.env.DEV) return;
		for (const { label, values } of categories) {
			for (const [name, value] of Object.entries(values)) {
				if (!series.some((one) => one.name === name)) {
					console.warn(`BarChart: "${label}" has a value for "${name}", but no series has that name.`);
				} else if (stacked && Number(value) < 0) {
					console.warn(`BarChart: a stack can't show minus numbers, so "${label}" is drawn without "${name}".`);
				}
			}
		}
	});
</script>

<figure
	class="bar-chart"
	aria-label={ariaLabel}
	style:--height="{height}px"
	style:--below-zero={percent(ticks[0])}
>
	{#if series.length > 1}
		<div class="legend" aria-hidden="true">
			{#each series as { name, colour }, i (i)}
				<span><i class="swatch" style:background={colour}></i>{name}</span>
			{/each}
		</div>
	{/if}

	<div class={['frame', { stacked, minus: ticks[0] < 0 }]}>
		<div class="ticks" aria-hidden="true">
			{#each ticks as tick (tick)}<span>{format(tick)}</span>{/each}
		</div>

		<div class="plot">
			<div class="lines" aria-hidden="true">
				{#each ticks as tick (tick)}<i class={{ zero: tick === 0 }}></i>{/each}
			</div>

			<div class="tfe-chart-row">
				{#each columns as { label, bars, drawn }, i (i)}
					<!-- Tab stops here so that everybody can read a name that's been cut short. -->
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						class="column"
						role="img"
						tabindex="0"
						aria-label="{label}: {bars.map(({ name, text }) => `${name} ${text}`).join(', ')}"
					>
						<div class="bars">
							{#each drawn as { name, colour, value, text } (name)}
								<div class={['bar', { down: value! < 0 }]} style:height={percent(value!)} style:background-color={colour}>
									<div class="number"><span data-longest={longest}>{text}</span></div>
								</div>
							{/each}
						</div>
						<div class="caption">{label}</div>

						<div class="tip" style:--middle="{((i + 0.5) / columns.length) * 100}%">
							<strong>{label}</strong>
							{#each bars as { name, colour, text }, n (n)}
								<span><i class="swatch" style:background={colour}></i>{name} <b>{text}</b></span>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>

	<div class="for-screen-readers">
		<table>
			<caption>{ariaLabel}</caption>
			<thead>
				<tr><td></td>{#each series as { name }, i (i)}<th scope="col">{name}</th>{/each}</tr>
			</thead>
			<tbody>
				{#each columns as { label, bars }, i (i)}
					<tr><th scope="row">{label}</th>{#each bars as { text }, n (n)}<td>{text}</td>{/each}</tr>
				{/each}
			</tbody>
		</table>
	</div>
</figure>

<style>
	:global([data-theme='light']) .bar-chart { color-scheme: light; }
	:global([data-theme='dark']) .bar-chart { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .bar-chart { color-scheme: light; }

	.bar-chart {
		--paper: light-dark(#fff, #18191c);
		--ink: light-dark(#1f2937, #f3f4f6);
		--quiet: light-dark(#4b5563, #b5becf);
		--line: light-dark(#e5e7eb, #374151);
		--axis: light-dark(#9ca3af, #6b7280);
		--highlight: light-dark(#0000000d, #ffffff14);
		position: relative;
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		color-scheme: light dark;
		background: var(--paper);
		color: var(--quiet);
		font: 0.75rem/1.25rem system-ui, sans-serif;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		font-size: 0.8125rem;
	}
	.swatch {
		display: inline-block;
		width: 0.75rem;
		height: 0.75rem;
		margin-right: 0.4rem;
		border-radius: 3px;
		vertical-align: -0.1em;
		forced-color-adjust: none;
	}

	/* The first part is as wide as the longest number beside the lines. The bars share the rest. */
	.frame {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem;
	}
	.ticks,
	.lines {
		display: flex;
		flex-direction: column-reverse;
		justify-content: space-between;
		height: var(--height);
		margin-top: 1.5rem; /* Room for a number above the tallest bar. */
	}
	.ticks span {
		line-height: 0;
		text-align: right;
		white-space: nowrap;
	}
	.lines {
		position: absolute;
		inset: 0 0 auto;
		pointer-events: none; /* So a tap goes through to the column. */
	}
	.lines i {
		height: 1px;
		margin-block: -0.5px;
		background: var(--line);
	}
	.lines .zero {
		background: var(--axis);
	}

	/* If the bars need more room, only they scroll. The tip is placed in .plot, so it's never cut off. */
	.plot {
		position: relative;
	}
	.tfe-chart-row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(2.1rem, 1fr);
		box-sizing: border-box;
		min-height: calc(var(--height) + 2.75rem);
		padding-top: 1.5rem;
		overflow-x: auto;
	}
	.column {
		min-width: 0;
		border-radius: 4px;
	}
	.column:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: -2px;
	}

	.bars {
		display: flex;
		justify-content: center;
		gap: 2px;
		height: var(--height);
		padding-inline: 9%;
	}
	/* Bars stand on the zero line, and minus ones hang from it. */
	.bar {
		position: relative;
		bottom: var(--below-zero);
		flex: 0 1 4.5rem;
		align-self: flex-end;
		min-width: 0;
		border-radius: 4px 4px 0 0;
		background: #888;
		forced-color-adjust: none;
	}
	.bar.down {
		top: calc(100% - var(--below-zero));
		bottom: auto;
		align-self: flex-start;
		border-radius: 0 0 4px 4px;
	}
	.stacked .bars {
		flex-direction: column-reverse;
		justify-content: flex-start;
		gap: 0;
	}
	.stacked .bar {
		container-type: size;
		box-sizing: border-box;
		flex: none;
		align-self: center;
		width: min(100%, 4.5rem);
		padding-top: 2px; /* A thin gap between one colour and the next. */
		border-radius: 0;
		background-clip: content-box;
	}

	/* A number that's too wide drops to a second line, and only the first line shows. */
	.number {
		position: absolute;
		inset: auto 0 100%;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		height: 1.25rem;
		overflow: hidden;
		color: var(--ink);
		font-weight: 600;
		white-space: nowrap;
	}
	.down .number {
		inset: 100% 0 auto;
	}
	.number::before {
		content: '';
		height: 100%;
	}
	/* Every number takes as much room as the longest, so they all show or none do. */
	.number span {
		text-align: center;
	}
	.number span::after {
		content: attr(data-longest);
		display: block;
		height: 0;
		visibility: hidden;
	}
	.stacked .number {
		inset: calc(50% - 0.625rem) 0 auto;
	}
	.stacked .number span {
		padding-inline: 0.3rem;
		border-radius: 4px;
		background: var(--paper);
	}
	@container (height < 1.5rem) {
		.number {
			display: none;
		}
	}

	.caption {
		margin-inline: 2px;
		overflow: hidden;
		font-weight: 600;
		text-align: center;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.minus .caption {
		margin-top: 1.25rem; /* Room for a number under the lowest bar. */
	}

	/* Its left edge moves back by the same share, so it never leaves the chart. */
	.tip {
		position: absolute;
		z-index: 1;
		top: 0;
		left: var(--middle);
		display: none;
		box-sizing: border-box;
		width: max-content;
		max-width: 100%;
		padding: 0.4rem 0.6rem;
		transform: translateX(calc(-1 * var(--middle)));
		border: 1px solid var(--axis);
		border-radius: 6px;
		background: var(--paper);
		color: var(--ink);
		overflow-wrap: anywhere;
		text-align: left;
		pointer-events: none;
	}
	.tip strong,
	.tip span {
		display: block;
	}
	.column:focus {
		background: var(--highlight);
	}
	.column:focus .tip {
		display: block;
	}
	@media (hover: hover) {
		.column:hover {
			background: var(--highlight);
		}
		.column:hover .tip {
			z-index: 2;
			display: block;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.bar {
			animation: grow 0.6s cubic-bezier(0.22, 1, 0.36, 1);
			transition: height 0.35s;
		}
	}
	@keyframes grow {
		from {
			height: 0;
		}
	}

	.for-screen-readers {
		position: absolute;
		top: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
