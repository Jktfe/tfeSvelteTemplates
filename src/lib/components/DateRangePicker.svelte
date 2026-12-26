<!--
  DateRangePicker — two months side by side, to choose a first day and a last day.

  After the first day, the days light up as you point at them, so you can see what
  you're about to choose. Choosing a day before the first one starts again.

  Arrow keys move by a day or a week, Page Up and Page Down by a month, and Home
  and End to the ends of the week. Enter chooses.

  No dependencies beyond Svelte 5.
  Start with:
    let stay = $state({ start: null, end: null });
    <DateRangePicker bind:value={stay} label="Your stay" />
-->
<script lang="ts" module>
	/** Days are text, such as '2026-06-15'. */
	export interface DateRange {
		start: string | null;
		end: string | null;
	}

	export interface DateRangePickerProps {
		value?: DateRange;
		/** What the days are for. */
		label?: string;
		/** What to call the days in a form. With 'stay', they're sent as stay-start and stay-end. */
		name?: string;
		/** The first and last days people can choose. */
		min?: string;
		max?: string;
		/** The language, and where the week starts. */
		locale?: string;
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';

	let { value = $bindable({ start: null, end: null }), label = 'Dates', name, min = '', max = '', locale = 'en-GB' }: DateRangePickerProps = $props();

	let months: HTMLElement;
	let whole: HTMLElement;
	const atFirst = $state.snapshot(value); // A form's reset button goes back to this. A copy, as the page can change its own.

	// Days are text, such as '2026-06-15', so < and > put them in order. Adding is done in
	// UTC, where every day has 24 hours, so the clocks changing can't lose one.
	const toText = (date: Date) => date.toISOString().slice(0, 10);

	const addDays = (day: string, count: number) => toText(new Date(Date.parse(day) + count * 24 * 60 * 60 * 1000));

	function addMonths(day: string, count: number) {
		const [year, month, date] = day.split('-').map(Number);
		const lastDate = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
		return toText(new Date(Date.UTC(year, month - 1 + count, Math.min(date, lastDate)))); // There's no 31 February.
	}

	const say = (day: string, options: Intl.DateTimeFormatOptions) =>
		new Date(day).toLocaleDateString(locale, { ...options, timeZone: 'UTC', calendar: 'gregory' });

	/** The nearest day people are allowed to choose. */
	const allowed = (day: string) => (min && day < min ? min : max && day > max ? max : day);

	/** The day this place starts its week on: 1 is Monday, and 7 is Sunday. Some browsers don't know, so they get Monday. */
	const weekStart = $derived.by(() => {
		const place = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
		return (place.getWeekInfo?.() ?? place.weekInfo)?.firstDay ?? 1;
	});
	/** How far along its week a day is, from 0 to 6. */
	const column = (day: string) => (new Date(day).getUTCDay() - weekStart + 7) % 7;

	const monthOf = (day: string) => `${day.slice(0, 7)}-01`;

	const today = new Date().toLocaleDateString('sv'); // Swedish dates look like 2026-06-15.
	/** The day the keyboard is on. */
	let current = $state(untrack(() => allowed(value.start ?? today)));
	/** The month on the left. */
	let left = $state(untrack(() => monthOf(current)));

	/** The days in a month, in weeks. The gaps at either end are ''. */
	function weeksOf(month: string) {
		const start = addDays(month, -column(month));
		return Array.from({ length: 6 }, (_, week) =>
			Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)).map((day) => (monthOf(day) === month ? day : ''))
		);
	}

	let pointedAt = $state('');
	/** The last day, or where it would be if you chose the day you're pointing at. */
	const end = $derived(value.end ?? pointedAt);
	const isChosen = (day: string) => day === value.start || (!!value.start && day > value.start && day <= end);

	async function goTo(day: string) {
		current = allowed(day);
		if (current < left) left = monthOf(current);
		else if (monthOf(current) > addMonths(left, 1)) left = addMonths(monthOf(current), -1);
		await tick();
		months.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
	}

	function step(count: number) {
		left = addMonths(left, count);
		current = allowed(addMonths(current, count));
	}

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== whole.closest('form')) return;
		setTimeout(() => {
			if (event.defaultPrevented) return;
			value = atFirst;
			pointedAt = '';
			current = allowed(value.start ?? today);
			left = monthOf(current);
		});
	}

	function choose(day: string) {
		current = day;
		pointedAt = '';
		if (value.start && !value.end && day >= value.start) value = { start: value.start, end: day };
		else value = { start: day, end: null };
	}

	function onkeydown(event: KeyboardEvent) {
		// Holding Enter a moment too long shouldn't choose the first day as the last one too.
		if (event.key === 'Enter' && event.repeat) event.preventDefault();
		// In Arabic and Hebrew, the days run from right to left.
		const right = getComputedStyle(event.target as Element).direction === 'rtl' ? -1 : 1;
		const next = {
			ArrowLeft: () => addDays(current, -right),
			ArrowRight: () => addDays(current, right),
			ArrowUp: () => addDays(current, -7),
			ArrowDown: () => addDays(current, 7),
			Home: () => addDays(current, -column(current)),
			End: () => addDays(current, 6 - column(current)),
			PageUp: () => addMonths(current, -1),
			PageDown: () => addMonths(current, 1)
		}[event.key];
		if (!next) return;
		event.preventDefault();
		goTo(next());
	}
</script>

<svelte:document onreset={reset} />

<div class="date-range" role="group" aria-label={label} bind:this={whole}>
	{#if name && value.start}<input type="hidden" name="{name}-start" value={value.start} />{/if}
	{#if name && value.end}<input type="hidden" name="{name}-end" value={value.end} />{/if}
	<div class="months" bind:this={months}>
		<button type="button" class="step" aria-label="Previous month" aria-disabled={!!min && min >= left} onclick={() => (!min || min < left) && step(-1)}>←</button>
		{#each [left, addMonths(left, 1)] as month (month)}
			<table role="grid" {onkeydown} onpointerleave={() => (pointedAt = '')}>
				<caption aria-live="polite">{say(month, { month: 'long', year: 'numeric' })}</caption>
				<thead>
					<tr>
						{#each { length: 7 }, i}<th scope="col">{say(addDays(month, i - column(month)), { weekday: 'short' })}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each weeksOf(month) as week, w (w)}
						<tr>
							{#each week as day, d (d)}
								<td role="gridcell" aria-selected={!!day && isChosen(day)} class={{ first: day && day === value.start, last: day && day === end }}>
									{#if day}
										<button
											type="button"
											class="day"
											tabindex={day === current ? 0 : -1}
											disabled={day !== allowed(day)}
											aria-label={say(day, { dateStyle: 'full' })}
											aria-pressed={day === value.start || day === value.end}
											aria-current={day === today ? 'date' : undefined}
											onpointerenter={() => (pointedAt = day === allowed(day) ? day : '')}
											onfocus={() => (pointedAt = day)}
											onclick={() => choose(day)}>{Number(day.slice(8))}</button
										>
									{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		{/each}
		<button type="button" class="step" aria-label="Next month" aria-disabled={!!max && max < addMonths(left, 2)} onclick={() => (!max || max >= addMonths(left, 2)) && step(1)}>→</button>
	</div>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.date-range {
		color-scheme: light dark;
		--accent: var(--date-color, light-dark(#4f46e5, #a5b4fc));
		--paper: light-dark(white, #1c1c28);
		--line: light-dark(#d4d4dd, #45455a);
	}
	:global([data-theme='light']) .date-range {
		color-scheme: light;
	}
	:global([data-theme='dark']) .date-range {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .date-range {
		color-scheme: light;
	}

	.date-range {
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 1rem;
		background: var(--paper);
		color: light-dark(#1c1c28, #f1f1f5);
	}

	/* Side by side if they fit, and one above the other if they don't. */
	.months {
		font-size: min(1em, 6vw); /* Seven days have to fit side by side, even with large text. */
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		position: relative;
	}
	table {
		flex: 1 1 15rem;
		width: 0; /* Equal columns need a width to share out. The line above gives the real one. */
		border-spacing: 0 2px;
		table-layout: fixed;
	}
	caption {
		padding: 8px 40px;
		font-weight: 700;
	}
	th {
		font-size: 0.75em;
		font-weight: 400;
	}
	td {
		padding: 0;
	}

	.months button {
		border: 0;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.months button:hover {
		background: color-mix(in srgb, var(--accent) 20%, transparent);
	}
	.months button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.months :is(:disabled, [aria-disabled='true']) {
		opacity: 0.4;
		background: none;
		cursor: not-allowed;
	}

	.step {
		position: absolute;
		top: 0;
		inset-inline-start: 0;
		width: 40px;
		height: 40px;
	}
	.step:last-of-type {
		inset-inline: auto 0;
	}
	.step:dir(rtl) {
		scale: -1 1; /* Points the arrows outwards again. */
	}

	.months .day {
		width: 100%;
		height: 2.5em;
		padding: 0;
	}
	.day[aria-current] {
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	/* The chosen days join up, with round ends. */
	[aria-selected='true'] {
		background: color-mix(in srgb, var(--accent) 25%, transparent);
	}
	.first {
		border-start-start-radius: 0.5rem;
		border-end-start-radius: 0.5rem;
	}
	.last {
		border-start-end-radius: 0.5rem;
		border-end-end-radius: 0.5rem;
	}
	[aria-selected='true']:is(.first, .last) .day {
		background: var(--accent);
		color: light-dark(white, #1c1c28);
		font-weight: 700;
	}

	/* High contrast takes our colours away, so use the computer's own. */
	@media (forced-colors: active) {
		[aria-selected='true'],
		[aria-selected='true']:is(.first, .last) .day {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
		[aria-selected='true'] .day:focus-visible {
			outline-color: HighlightText;
			outline-offset: -4px;
		}
		.months .day[aria-current] {
			border: 2px solid;
		}
	}
</style>
