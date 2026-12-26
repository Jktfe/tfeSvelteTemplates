<!--
  DatePicker — a button that opens a calendar, to choose one day.

  Arrow keys move by a day or a week, Page Up and Page Down by a month, and Home
  and End to the ends of the week. Enter chooses, and Escape closes.

  The browser has one too: <input type="date">. Use this one when it has to match
  your page, or look the same for everybody.

  No dependencies beyond Svelte 5.
  Start with <DatePicker bind:value={day} label="Dentist" />, where day is text, such as '2026-06-15'.
-->
<script lang="ts" module>
	export interface DatePickerProps {
		/** The chosen day, such as '2026-06-15', or '' for none. */
		value?: string;
		/** What the day is for. Screen readers say it before the day. */
		label?: string;
		/** What to call the day in a form. It's sent as '2026-06-15'. */
		name?: string;
		/** What the button says before a day is chosen. */
		placeholder?: string;
		/** The first and last days people can choose. */
		min?: string;
		max?: string;
		/** The language, and where the week starts. */
		locale?: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let {
		value = $bindable(''),
		label = 'Date',
		name,
		placeholder = 'Choose a day',
		min = '',
		max = '',
		locale = 'en-GB',
		disabled = false
	}: DatePickerProps = $props();

	let button: HTMLButtonElement;
	let dialog: HTMLDialogElement;
	const id = $props.id();
	const start = value; // A form's reset button goes back to this.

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

	/** Whether this is a real day. '2026-02-31' isn't. */
	function isDay(day: string) {
		return !isNaN(Date.parse(day)) && addDays(day, 0) === day;
	}

	/** The day this place starts its week on: 1 is Monday, and 7 is Sunday. Some browsers don't know, so they get Monday. */
	const weekStart = $derived.by(() => {
		const place = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
		return (place.getWeekInfo?.() ?? place.weekInfo)?.firstDay ?? 1;
	});
	/** How far along its week a day is, from 0 to 6. */
	const column = (day: string) => (new Date(day).getUTCDay() - weekStart + 7) % 7;

	const chosen = $derived(isDay(value) ? value : '');
	const text = $derived(chosen ? say(chosen, { day: 'numeric', month: 'long', year: 'numeric' }) : placeholder);

	let today = $state('');
	/** The day the keyboard is on. The calendar shows its month. */
	let current = $state('');

	const month = $derived(current.slice(0, 7));
	const hasPrevious = $derived(!min || min.slice(0, 7) < month);
	const hasNext = $derived(!max || max.slice(0, 7) > month);
	/** Six weeks, so the calendar never changes height. */
	const weeks = $derived.by(() => {
		if (!current) return [];
		const first = `${month}-01`;
		const start = addDays(first, -column(first));
		return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
	});

	async function goTo(day: string) {
		current = allowed(day);
		await tick();
		dialog.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
	}

	function open() {
		today = new Date().toLocaleDateString('sv'); // Swedish dates look like 2026-06-15.
		goTo(chosen || today);
		dialog.showModal();
	}

	function choose(day: string) {
		value = day;
		dialog.close();
	}

	/** Opening moves the keyboard to a day, and choosing one moves it back. A held Enter would press each in turn.
	    So a held Enter doesn't carry on into here, or out of here. */
	let enterBeganInside = false;

	function ignoreHeldEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const inside = event.composedPath().includes(dialog);
		if (!event.repeat) enterBeganInside = inside;
		else if (inside !== enterBeganInside) event.preventDefault();
	}

	function onkeydown(event: KeyboardEvent) {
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

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== button.form) return;
		setTimeout(() => {
			if (!event.defaultPrevented) value = start;
		});
	}
</script>

<svelte:window onkeydown={ignoreHeldEnter} />
<svelte:document onreset={reset} />

<div class="date-picker">
	<input type="hidden" {name} value={chosen} {disabled} />
	<button bind:this={button} type="button" class="field" style:anchor-name="--{id}" aria-haspopup="dialog" aria-label="{label}: {text}" {disabled} onclick={open}>
		{text}
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></svg>
	</button>

	<!-- A dialog looks after Escape, and stays on top of everything. A click on the dialog itself is a click outside the calendar. -->
	<dialog
		bind:this={dialog}
		style:position-anchor="--{id}"
		aria-label={label}
		onclose={() => button.focus()}
		onclick={(event) => event.target === dialog && dialog.close()}
	>
		{#if current}
			<div class="months">
				<button type="button" class="step" aria-label="Previous month" aria-disabled={!hasPrevious} onclick={() => hasPrevious && (current = allowed(addMonths(current, -1)))}>←</button>
				<table role="grid" {onkeydown}>
					<caption aria-live="polite">{say(current, { month: 'long', year: 'numeric' })}</caption>
					<thead>
						<tr>
							{#each weeks[0] as day (day)}<th scope="col">{say(day, { weekday: 'short' })}</th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each weeks as week, w (w)}
							<tr>
								{#each week as day (day)}
									<td role="gridcell" aria-selected={day === chosen}>
										<button
											type="button"
											class={['day', { faint: !day.startsWith(month) }]}
											tabindex={day === current ? 0 : -1}
											disabled={day !== allowed(day)}
											aria-label={say(day, { dateStyle: 'full' })}
											aria-current={day === today ? 'date' : undefined}
											onclick={() => choose(day)}>{Number(day.slice(8))}</button
										>
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
				<button type="button" class="step" aria-label="Next month" aria-disabled={!hasNext} onclick={() => hasNext && (current = allowed(addMonths(current, 1)))}>→</button>
			</div>
		{/if}
	</dialog>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.date-picker {
		color-scheme: light dark;
		--accent: var(--date-color, light-dark(#4f46e5, #a5b4fc));
		--paper: light-dark(white, #1c1c28);
		--line: light-dark(#d4d4dd, #45455a);
	}
	:global([data-theme='light']) .date-picker {
		color-scheme: light;
	}
	:global([data-theme='dark']) .date-picker {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .date-picker {
		color-scheme: light;
	}

	.field {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		box-sizing: border-box;
		width: 100%;
		max-width: 18rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--line);
		border-radius: 0.75rem;
		background: var(--paper);
		color: light-dark(#1c1c28, #f1f1f5);
		font: inherit;
		text-align: start;
		cursor: pointer;
	}
	.field:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	svg {
		flex: none;
		width: 1.25em;
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}

	/* In the middle of the screen, unless the browser can put it by the button. */
	dialog {
		box-sizing: border-box;
		width: 20rem;
		max-width: calc(100vw - 16px);
		margin: auto;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: 1rem;
		background: var(--paper);
		color: light-dark(#1c1c28, #f1f1f5);
		box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 0.25);
	}
	dialog::backdrop {
		background: none;
	}
	@supports (top: anchor(bottom)) {
		dialog {
			inset: anchor(bottom) auto auto anchor(left);
			margin: 0.4rem 0;
			/* With no room below, try above or to the side, and then the middle of the screen. */
			position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline, --date-picker-middle;
		}
	}
	@position-try --date-picker-middle {
		inset: 0;
		margin: auto;
	}

	.months {
		font-size: min(1em, 6vw); /* Seven days have to fit side by side, even with large text. */
		position: relative;
		padding: 12px;
	}
	table {
		width: 100%;
		border-spacing: 2px;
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
	.months button:focus-visible,
	.field:focus-visible {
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
		top: 12px;
		inset-inline-start: 12px;
		width: 40px;
		height: 40px;
	}
	.step:last-of-type {
		inset-inline: auto 12px;
	}
	.step:dir(rtl) {
		scale: -1 1; /* Points the arrows outwards again. */
	}

	.months .day {
		width: 100%;
		padding: 0;
		aspect-ratio: 1;
	}
	.faint {
		opacity: 0.65;
	}
	.day[aria-current] {
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	[aria-selected='true'] .day {
		background: var(--accent);
		color: light-dark(white, #1c1c28);
		font-weight: 700;
	}

	/* High contrast takes our colours away, so use the computer's own. */
	@media (forced-colors: active) {
		[aria-selected='true'] .day {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
		.months .day[aria-current] {
			border: 2px solid;
		}
	}
</style>
