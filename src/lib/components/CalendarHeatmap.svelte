<!-- Pass daily counts to see a year or a month at a time. Svelte 5, no extras. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { SvelteDate } from 'svelte/reactivity';

	export interface CalendarDataPoint {
		date: string;
		value: number;
	}

	export interface CalendarHeatmapProps {
		data: CalendarDataPoint[];
		startDate?: Date;
		endDate?: Date;
		colorLow?: string;
		colorHigh?: string;
		showWeekLabels?: boolean;
		showMonthLabels?: boolean;
		showLegend?: boolean;
		levels?: number;
		tooltipFormatter?: (date: string, value: number) => string;
		onCellClick?: (date: string, value: number) => void;
		class?: string;
	}

	let {
		data = [], startDate, endDate, colorLow = 'var(--low)', colorHigh = 'var(--high)',
		showWeekLabels = true, showMonthLabels = true, showLegend = true, levels = 5,
		tooltipFormatter, onCellClick, class: className
	}: CalendarHeatmapProps = $props();

	const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const monthName = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
	// Swedish dates use the same YYYY-MM-DD order as the data.
	const iso = new Intl.DateTimeFormat('sv-SE');
	const dateName = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
	const palette = $derived.by(() => {
		const n = Math.max(2, Math.min(10, Math.floor(levels) || 5));
		return Array.from({ length: n }, (_, i) =>
			`color-mix(in srgb, ${colorLow}, ${colorHigh} ${100 * i / (n - 1)}%)`
		);
	});

	// Only the reader's browser knows which day it is. Explicit ranges also render on the server.
	let today = $state<number>();
	onMount(() => { today = Date.now(); });
	const waiting = $derived(!endDate && today === undefined);

	// Advance by local calendar days. Midnight to midnight isn't always 24 hours.
	const days = $derived.by(() => {
		if (waiting) return [];
		const end = new SvelteDate(endDate ?? today!);
		end.setHours(12, 0, 0, 0);
		const cursor = new SvelteDate(startDate ?? end);
		cursor.setHours(12, 0, 0, 0);
		if (!startDate) cursor.setDate(cursor.getDate() - 364);

		const values = new Map(data.filter(item => Number.isFinite(item.value)).map(item => [item.date, item.value]));
		let max = 1;
		for (const value of values.values()) max = Math.max(max, value);
		// JavaScript counts Sunday as zero. Put it at the end of the week.
		const offset = (cursor.getDay() + 6) % 7;
		const rows = [];
		for (; cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
			const date = iso.format(cursor);
			const value = values.get(date);
			// Leave the zero shade for recorded zeros. Missing days get stripes.
			const colour = value === undefined ? undefined
				: palette[Math.ceil(Math.max(0, value) / max * (palette.length - 1))];
			const text = value === undefined ? `${dateName.format(cursor)} · No data`
				: tooltipFormatter?.(date, value) ?? `${dateName.format(cursor)}: ${value}`;
			rows.push({
				date, value, text, colour, month: monthName.format(cursor),
				number: cursor.getDate(), weekday: (offset + rows.length) % 7,
				week: Math.floor((offset + rows.length) / 7)
			});
		}
		return rows;
	});

	const months = $derived([...new Set(days.map(day => day.month))]);
	const weeks = $derived((days.at(-1)?.week ?? 0) + 1);
	let chosen = $state('');
	let hover = $state('');
	const current = $derived(days.find(day => day.date === chosen) ?? days.at(-1));
	const monthIndex = $derived(months.indexOf(current?.month ?? ''));
	const preview = $derived(days.find(day => day.date === hover) ?? current);

	// Remember the preferred day so 31 January → February → March returns to the 31st.
	let preferred = $state(0);
	function turn(step: number) {
		const month = months[monthIndex + step];
		if (!month || !current) return;
		preferred ||= current.number;
		const page = days.filter(day => day.month === month);
		chosen = (page.find(day => day.number >= preferred) ?? page[page.length - 1]).date;
		hover = '';
	}

	function choose(index: number) {
		chosen = days[index].date;
		preferred = days[index].number;
		hover = '';
	}

	async function navigate(event: KeyboardEvent, index: number) {
		// Weeks run down the year view and across the month view.
		const grid = (event.currentTarget as HTMLButtonElement).parentElement!;
		const year = getComputedStyle(grid).gridAutoFlow === 'column';
		const moves: Record<string, number> = {
			ArrowUp: year ? -1 : -7, ArrowDown: year ? 1 : 7,
			ArrowLeft: year ? -7 : -1, ArrowRight: year ? 7 : 1,
			Home: -index, End: days.length - 1 - index
		};
		if (!Object.hasOwn(moves, event.key)) return;
		event.preventDefault();
		const next = index + moves[event.key];
		if (!days[next]) return;
		choose(next);
		await tick();
		grid.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
	}
</script>

<div class={['calendar-heatmap-container', className]} role="region" aria-label="Activity calendar heatmap">
	{#if waiting}
		<p class="loading">Loading calendar…</p>
	{:else if current}
		<div class={['calendar', { automatic: !endDate, compact: weeks > 54 || weeks < 8 }]} style:--weeks={weeks}>
			<div class="paging">
				<button type="button" aria-label="Previous month" aria-disabled={monthIndex === 0} onclick={() => turn(-1)}>‹</button>
				<strong aria-live="polite">{current.month}</strong>
				<button type="button" aria-label="Next month" aria-disabled={monthIndex === months.length - 1} onclick={() => turn(1)}>›</button>
			</div>
			<div class="grid">
				{#if showWeekLabels}
					{#each weekdays as name, i (name)}
						<span aria-hidden="true" class="weekday-label" style:--day={i + 2}>{name}</span>
					{/each}
				{/if}
				{#each days as day, index (day.date)}
					{#if showMonthLabels && day.number === 1 && day.week < weeks - 1}
						<span class="month-label" aria-hidden="true" style:grid-column={day.week + 2}>{day.month.slice(0, 3)}</span>
					{/if}
					<button type="button"
						class={['calendar-cell', { outside: day.month !== current.month, missing: day.value === undefined }]}
						style:--day={day.weekday + 2} style:--week={day.week + 2} style:--colour={day.colour}
						aria-label={day.text} tabindex={day === current ? 0 : -1}
						onkeydown={event => navigate(event, index)}
						onfocus={() => choose(index)}
						onpointerenter={event => { if (event.pointerType === 'mouse') hover = day.date; }}
						onpointerleave={() => hover = ''}
						onclick={() => {
							choose(index);
							if (day.value !== undefined) onCellClick?.(day.date, day.value);
						}}
					>
						<span>{day.number}</span><b>{day.value ?? '–'}</b>
					</button>
				{/each}
			</div>
			<p class="detail">{preview?.text}</p>
			{#if showLegend}
				<div class="legend">
					<span>Less</span>
					{#each palette as colour, i (i)}
						<span class="legend-cell" style:background={colour}></span>
					{/each}
					<span>More</span>
					<span class="key"><i class="missing"></i> No data</span>
				</div>
			{/if}
		</div>
	{:else}
		<p>No days in this range.</p>
	{/if}
</div>

<style>
	.calendar-heatmap-container {
		container-type: inline-size;
		color-scheme: light dark;
		color: light-dark(#20242c, #f4f4f7);
		--low: light-dark(#e2e7ec, #363e4a);
		--high: light-dark(#166642, #65deab);
		--focus: light-dark(#143986, #ffdc83);
		--muted: light-dark(#525968, #bdc9d6);
	}
	:global([data-theme='light']) .calendar-heatmap-container { color-scheme: light; }
	:global([data-theme='dark']) .calendar-heatmap-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .calendar-heatmap-container { color-scheme: light; }

	/* Reserve the same space while the browser works out today’s date. */
	.loading { margin: 0; text-align: center; }
	.loading, .automatic { min-height: 24.5rem; }
	.calendar { max-width: 32rem; margin: auto; }
	.paging, .legend, .key { display: flex; align-items: center; gap: 4px; }
	.paging { justify-content: space-between; text-align: center; margin-bottom: 8px; }
	button {
		cursor: pointer;
		padding: 0;
		border: 0;
		font: inherit;
		color: inherit;
		border-radius: 5px;
		min-width: 0;
	}
	.paging button { flex: 0 0 44px; height: 44px; font-size: 1.5rem; background: var(--low); }
	button[aria-disabled='true'] { opacity: 0.45; cursor: default; }
	.grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 3px;
		font-size: 0.75rem;
		text-align: center;
		color: var(--muted);
	}
	.month-label { display: none; }
	.weekday-label { font-size: min(0.75rem, 4.8cqi); }
	.calendar-cell {
		grid-column: calc(var(--day) - 1);
		display: grid;
		align-content: center;
		color: light-dark(#20242c, #f4f4f7);
		background: light-dark(#fff, #20242c);
		min-height: 48px;
		box-shadow: inset 0 -7px var(--colour);
		padding-bottom: 6px;
		font-size: min(0.8rem, 5.5cqi);
	}
	.calendar-cell.outside { display: none; }
	.calendar-cell span { color: var(--muted); font-size: 0.85em; }
	.calendar-cell b { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
	.missing { background: repeating-linear-gradient(135deg, var(--low) 0 2px, transparent 2px 5px); }
	button:focus-visible, .calendar-cell[tabindex='0'] { outline: 2px solid var(--focus); outline-offset: 0; }
	@media (hover: hover) {
		button:hover:not([aria-disabled='true']) { outline: 2px solid var(--focus); }
	}
	.detail { margin: 14px 0 8px; text-align: center; overflow-wrap: anywhere; font-size: 0.95rem; }
	.legend { justify-content: center; flex-wrap: wrap; color: var(--muted); font-size: 0.75rem; }
	.legend-cell, .key i { width: 12px; height: 12px; border-radius: 3px; }
	.key { margin-left: 6px; }

	@media not (pointer: coarse) {
		@container (min-width: 46rem) {
			/* Seven rows grow with the width until the squares reach their maximum size. */
			.loading, .automatic:not(.compact) { min-height: clamp(11.5rem, 13.3cqi + 5.5rem, 15.5rem); }
			.calendar:not(.compact) { max-width: none; }
			.calendar:not(.compact) .paging, .calendar:not(.compact) .calendar-cell > * { display: none; }
			.calendar:not(.compact) .grid {
				grid-auto-flow: column;
				grid-template-columns: auto repeat(var(--weeks), minmax(0, 1fr));
				grid-template-rows: auto repeat(7, 1fr);
				gap: 2px;
				max-width: calc(40px + var(--weeks) * 23px);
				margin: auto;
			}
			.calendar:not(.compact) .month-label { display: block; grid-row: 1; }
			.calendar:not(.compact) .weekday-label { grid-area: var(--day) / 1; align-self: center; line-height: 1; text-align: left; padding-right: 6px; }
			.calendar:not(.compact) .calendar-cell {
				display: block;
				grid-area: var(--day) / var(--week);
				min-height: 0;
				padding: 0;
				aspect-ratio: 1;
				width: 100%;
				border-radius: 3px;
				box-shadow: none;
				background-color: var(--colour);
			}
		}
	}
</style>
