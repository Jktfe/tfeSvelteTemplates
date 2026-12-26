<!-- Gantt shows a task list or timeline. Start with <Gantt {tasks} />. Only Svelte 5 is needed. -->
<script lang="ts">
	export interface GanttProps {
		tasks: GanttTask[];
		startDate?: string | Date;
		endDate?: string | Date;
		dayWidth?: number;
		rowHeight?: number;
		labelWidth?: number;
		showWeekends?: boolean;
		showToday?: boolean;
		showDependencies?: boolean;
		showProgress?: boolean;
		dateFormat?: 'short' | 'long' | ((date: Date) => string);
		onTaskClick?: (task: GanttTask) => void;
		ariaLabel?: string;
		class?: string;
	}
	export interface GanttTask {
		id: string;
		name: string;
		start: string | Date;
		end: string | Date;
		progress?: number;
		dependencies?: string[];
		isMilestone?: boolean;
		color?: string;
		group?: string;
		assignee?: string;
	}

	let {
		tasks,
		startDate,
		endDate,
		dayWidth = 32,
		rowHeight = 36,
		labelWidth = 220,
		showWeekends = true,
		showToday = true,
		showDependencies = true,
		showProgress = true,
		dateFormat = 'short',
		onTaskClick,
		ariaLabel = 'Gantt chart',
		class: className = ''
	}: GanttProps = $props();

	const MS_PER_DAY = 24 * 60 * 60 * 1000;
	const HEADER_HEIGHT = 56;

	function toDate(value: string | number | Date): Date {
		// A bare ISO day parses as UTC. Read it at local midnight instead.
		if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) value += 'T00:00:00';
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- pure helper, no reactive state stored
		const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
		date.setHours(0, 0, 0, 0);
		return date;
	}

	function daysBetween(a: Date, b: Date): number {
		return Math.round((b.getTime() - a.getTime()) / MS_PER_DAY);
	}

	function addDays(date: Date, days: number): Date {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- pure helper, no reactive state stored
		const next = new Date(date.getTime());
		next.setDate(next.getDate() + days);
		return next;
	}

	function formatDate(date: Date): string {
		if (typeof dateFormat === 'function') return dateFormat(date);
		return date.toLocaleDateString('en-GB', {
			day: 'numeric',
			month: 'short',
			year: dateFormat === 'long' ? 'numeric' : undefined
		});
	}

	let available = $state(0);
	let choice = $state<'list' | 'timeline'>();
	const list = $derived(choice ? choice === 'list' : available < 600);
	const marker = $props.id();

	// Keep the original task for callbacks. Parse each end of its date range once.
	const dates = $derived(tasks.map(task => ({ task, start: toDate(task.start), end: toDate(task.end) })));
	const first = $derived(startDate ? toDate(startDate) :
		dates.reduce((min, d) => d.start < min ? d.start : min, dates[0]?.start ?? toDate(Date.now())));
	const last = $derived(endDate ? toDate(endDate) :
		dates.reduce((max, d) => d.end > max ? d.end : max, dates[0]?.end ?? first));
	const summary = $derived(tasks.length
		? `${tasks.length} task${tasks.length === 1 ? '' : 's'} from ${formatDate(first)} to ${formatDate(last)}`
		: 'Empty Gantt chart');

	// One calendar supplies the month headings, day numbers and weekend shading.
	const calendar = $derived.by(() => {
		const count = Math.max(1, daysBetween(first, last) + 1);
		const days = [];
		const months: { x: number; label: string; width: number }[] = [];
		for (let i = 0; i < count; i++) {
			const date = addDays(first, i);
			const x = i * dayWidth;
			if (!i || date.getDate() === 1) {
				const label = date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
				months.push({ x, label, width: 0 });
			}
			months[months.length - 1].width += dayWidth;
			days.push({ x, day: date.getDate(), weekend: [0, 6].includes(date.getDay()) });
		}
		return { days, months, width: count * dayWidth };
	});
	const today = $derived(daysBetween(first, toDate(Date.now())));
	const height = $derived(HEADER_HEIGHT + tasks.length * rowHeight);

	const names = $derived(new Map(tasks.map(t => [t.id, t.name])));
	const rows = $derived(dates.map(({ task, start, end }, i) => {
		// Count both endpoints. A one-day job still fills a whole day less the gap.
		const x = daysBetween(first, start) * dayWidth;
		const width = Math.max(8, (daysBetween(start, end) + 1) * dayWidth - 4);
		const y = HEADER_HEIGHT + (i + 0.5) * rowHeight;
		const progress = Math.min(100, Math.max(0, task.progress ?? 0));
		const waits = task.dependencies?.map(id => names.get(id) ?? id).join(', ');
		const detail = [
			task.isMilestone ? 'Milestone on ' + formatDate(start) :
				formatDate(start) + (end > start ? ' to ' + formatDate(end) : ''),
			task.progress != null && showProgress ? Math.round(progress) + '% complete' : '',
			waits ? 'Waits for ' + waits : ''
		].filter(Boolean).join(' · ');
		return { task, x, width, y, progress, detail,
			label: [task.name, task.assignee, detail].filter(Boolean).join(', ') };
	}));

	// Connect each predecessor's finish to this task's start, turning between rows.
	const arrows = $derived.by(() => {
		const byId = new Map(rows.map(row => [row.task.id, row]));
		const paths: string[] = [];
		const turn = Math.max(8, dayWidth / 4);
		for (const { task, x, y } of rows) {
			for (const id of task.dependencies ?? []) {
				const from = byId.get(id);
				if (!from) continue;
				const right = from.x + (from.task.isMilestone ? dayWidth / 2 + 9 : from.width);
				const left = task.isMilestone ? x + dayWidth / 2 - 9 : x;
				// Turn in the gap above or below the target, never through its neighbour.
				const mid = y - Math.sign(y - from.y) * rowHeight / 2;
				const bend = Math.abs(y - from.y) > rowHeight ? right + 2 : right + turn;
				paths.push(
					`M${right} ${from.y} L${bend} ${from.y} L${bend} ${mid} ` +
					`L${left - turn} ${mid} L${left - turn} ${y} L${left} ${y}`
				);
			}
		}
		return paths;
	});
</script>

<div class={['gantt', className]} bind:clientWidth={available} role="group" aria-label={ariaLabel + ' — ' + summary}
	style={`--row:${rowHeight}px; --labels:${labelWidth}px; --head:${HEADER_HEIGHT}px`}>
	{#if !rows.length}
		<p>No tasks yet.</p>
	{:else}
		<div class="tools">
			<span>{summary}</span>
			<button disabled={!available} onclick={() => choice = list ? 'timeline' : 'list'} type="button">
				{list ? 'Show timeline' : 'Show task list'}
			</button>
		</div>
		<div class={available ? (list ? 'plan' : 'chart') : 'pending'}>
			<div class="names">
				<div class="heading">Task</div>
				<ul role="list">
					{#each rows as row (row.task.id)}
						<li class="gantt-label-row">
							{#snippet description()}
								<strong>{row.task.name}</strong>
								{#if row.task.assignee}<span>{row.task.assignee}</span>{/if}
								<span class="details">{row.detail}</span>
							{/snippet}
							{#if available && list && onTaskClick}
								<button type="button" onclick={() => onTaskClick?.(row.task)}>{@render description()}</button>
							{:else}
								{@render description()}
							{/if}
						</li>
					{/each}
				</ul>
			</div>
			<!-- Arrow keys pan long timelines. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="gantt-scroll" tabindex="0" role="region" aria-label={ariaLabel + ' timeline'}>
				<svg width={calendar.width} {height} role="presentation">
					{#each calendar.days as day (day.x)}
						{#if day.weekend && showWeekends}
							<rect class="gantt-weekend" x={day.x} y="28" width={dayWidth} height={height - 28} />
						{/if}
						<text x={day.x + dayWidth / 2} y="47">{day.day}</text>
					{/each}
					{#each calendar.months as month (month.x)}
						<text x={month.x + month.width / 2} y="20">{month.width >= 70 ? month.label : month.label.slice(0, 3)}</text>
					{/each}
					{#if showToday && today >= 0 && today < calendar.days.length}
						<g class="gantt-today" transform={`translate(${(today + 0.5) * dayWidth},0)`}>
							<title>Today</title>
							<circle cy="30" r="3" /><path d={`M0 54 V${height}`} />
						</g>
					{/if}
					{#if showDependencies}
						<defs>
							<marker id={marker} markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
								<path d="M0 0 L6 3 L0 6Z" fill="currentColor" />
							</marker>
						</defs>
						{#each arrows as d, i (i)}
							<path class="gantt-dependency" {d} marker-end={`url(#${marker})`} />
						{/each}
					{/if}
					{#each rows as row (row.task.id)}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<g class={row.task.isMilestone ? 'gantt-milestone' : 'gantt-bar-group'}
							style:fill={row.task.color} role={onTaskClick ? 'button' : undefined}
							tabindex={onTaskClick ? 0 : undefined} aria-label={onTaskClick ? row.label : undefined}
							onclick={() => onTaskClick?.(row.task)}
							onkeydown={event => {
								if (onTaskClick && ['Enter', ' '].includes(event.key)) {
									event.preventDefault();
									onTaskClick(row.task);
								}
							}}>
							<title>{row.label}</title>
							{#if row.task.isMilestone}
								<polygon transform={`translate(${row.x + dayWidth / 2},${row.y})`} points="0,-9 9,0 0,9 -9,0" />
							{:else}
								<rect class="gantt-bar" x={row.x} y={row.y - rowHeight / 2 + 6} width={row.width} height={rowHeight - 12} rx="4" />
								{#if showProgress && row.progress}
									<rect class="gantt-bar-progress" x={row.x} y={row.y - rowHeight / 2 + 6} width={row.width * row.progress / 100} height={rowHeight - 12} rx="4" />
								{/if}
							{/if}
						</g>
					{/each}
				</svg>
			</div>
		</div>
	{/if}
</div>

<style>
	.gantt {
		container-type: inline-size;
		color-scheme: light dark;
		--rule: var(--gantt-border, light-dark(#dbe2e4, #39455a));
		--paper: var(--gantt-labels-bg, light-dark(#f4f7f6, #182438));
		--accent: var(--gantt-accent, light-dark(#146858, #70dcc4));
		background: var(--gantt-bg, light-dark(#fff, #0f172a));
		color: var(--gantt-fg, light-dark(#142d2a, #f1f5f9));
		border: 1px solid var(--rule);
		border-radius: 12px;
		overflow: hidden;
		font: 0.875rem/1.35 system-ui, sans-serif;
	}
	:global([data-theme='light']) .gantt { color-scheme: light; }
	:global([data-theme='dark']) .gantt { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .gantt { color-scheme: light; }
	.tools, p { padding: 0.75rem; margin: 0; }
	.tools { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; background: var(--paper); }
	button { cursor: pointer; background: transparent; color: inherit; font: inherit; text-align: left; border: 0; }
	.tools button { border: 1px solid; color: var(--accent); font-weight: 600; padding: 0.55rem 0.8rem; border-radius: 2rem; }
	button:hover { text-decoration: underline; }
	:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
	ul { list-style: none; padding: 0; margin: 0; }
	li, .heading { box-sizing: border-box; border-top: 1px solid var(--rule); }
	li span, strong { display: block; }
	li span { color: var(--gantt-muted, light-dark(#405956, #c7d1dd)); font-size: 0.8125rem; }
	.tools button:disabled { visibility: hidden; }
	.plan li, .pending li, li button { padding: 0.8rem; overflow-wrap: anywhere; }
	.plan li:has(button) { padding: 0; }
	li button { width: 100%; }
	.details { margin-top: 0.3rem; }
	.plan .heading, .plan .gantt-scroll, .pending .heading, .pending .gantt-scroll { display: none; }
	.chart, .pending { grid-template-columns: min(var(--labels), 42%) minmax(0, 1fr); }
	.chart { display: grid; }
	/* Match the timeline before scripts measure the width. Without scripting keep the list. */
	@media (scripting: enabled) {
		@container (min-width: 600px) {
			.pending { display: grid; }
			.pending .heading, .pending .gantt-scroll { display: block; }
			.pending li { height: var(--row); padding: 0 0.6rem; align-content: center; overflow: hidden; line-height: 1.15; white-space: nowrap; }
			.pending .details { display: none; }
		}
	}
	.names { min-width: 0; }
	.chart .names { border-right: 1px solid var(--rule); min-width: 0; background: var(--paper); }
	.heading { height: var(--head); padding: 1rem 0.6rem; font-weight: bold; }
	.chart li { position: relative; height: var(--row); display: flex; flex-direction: column; justify-content: center; padding-inline: 0.6rem; line-height: 1.15; }
	.chart strong, .chart span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.chart .details { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); }
	.gantt-scroll {
		overflow-x: auto;
		background: repeating-linear-gradient(transparent 0 calc(var(--row) - 1px), var(--rule) calc(var(--row) - 1px) var(--row))
			0 var(--head) / 100% calc(100% - var(--head)) no-repeat;
	}
	svg { display: block; max-width: none; }
	text { fill: currentColor; font-size: 12px; text-anchor: middle; }
	.gantt-weekend { fill: var(--gantt-weekend, light-dark(#eff3f2, #243349)); }
	.gantt-today { fill: var(--gantt-today, light-dark(#b02d30, #ffac95)); }
	.gantt-today path { stroke: var(--gantt-today, light-dark(#b02d30, #ffac95)); stroke-dasharray: 4 3; }
	.gantt-dependency { fill: none; stroke: var(--gantt-dependency, currentColor); stroke-width: 1.4; }
	.gantt-bar-group { fill: var(--gantt-bar, var(--accent)); }
	.gantt-bar-progress { fill: var(--gantt-bar-progress, #00182066); }
	.gantt-milestone { fill: var(--gantt-milestone, light-dark(#b34027, #ff9570)); }
	g[role='button'] { cursor: pointer; }
	g[role='button']:is(:hover, :focus-visible) { stroke: currentColor; stroke-width: 2; }
</style>
