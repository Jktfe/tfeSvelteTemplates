<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import DatabaseStatus from '$lib/components/DatabaseStatus.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Gantt from '$lib/components/Gantt.svelte';
	import type { GanttTask } from '$lib/components/Gantt.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const shell = catalogShellPropsForSlug('/gantt')!;
	const tasks = $derived(data.gantt.data);

	let lastClicked = $state<GanttTask | null>(null);

	let dayWidth = $state(32);
	let showWeekends = $state(true);
	let showToday = $state(true);
	let showDeps = $state(true);
	let showProgress = $state(true);

	let width = $state(0);
	const dinner: GanttTask[] = [
		{ id: 'shop', name: 'Brave the shops', assignee: 'Kit', start: '2026-12-20', end: '2026-12-21', progress: 100 },
		{ id: 'pudding', name: 'Make the pudding', assignee: 'Gran', start: '2026-12-22', end: '2026-12-23', dependencies: ['shop'], progress: 100 },
		{ id: 'peel', name: 'Peel 38 potatoes', assignee: 'Alex', start: '2026-12-24', end: '2026-12-24', dependencies: ['shop'], progress: 80 },
		{ id: 'oven', name: 'Turn the oven on', assignee: 'Dad', start: '2026-12-25', end: '2026-12-25', isMilestone: true },
		{ id: 'roast', name: 'Roast the potatoes', assignee: 'Alex', start: '2026-12-25', end: '2026-12-25', dependencies: ['peel', 'oven'] },
		{ id: 'table', name: 'Find a ninth chair', assignee: 'Kit', start: '2026-12-24', end: '2026-12-25', color: '#9e6136' },
		{ id: 'eat', name: 'Everyone sits down', assignee: 'All nine', start: '2026-12-25', end: '2026-12-25', dependencies: ['roast', 'table'], isMilestone: true },
		{ id: 'serve', name: 'Serve the pudding', assignee: 'Gran', start: '2026-12-25', end: '2026-12-25', dependencies: ['pudding', 'eat'] }
	];
	const notes: Record<string, string> = {
		shop: 'The queue starts in the car park.',
		pudding: 'Gran has sworn us to secrecy about the recipe.',
		peel: 'Eight to go. Nobody can find the peeler.',
		oven: 'Dad has to turn the dial as well as the light.',
		roast: 'The potatoes need peeling and the oven needs to be on.',
		table: 'The piano stool counts.',
		eat: 'Once the potatoes and the ninth chair arrive, we can eat.',
		serve: 'There is always room for pudding.'
	};
</script>

<svelte:head>
	<title>Gantt — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Native SVG Gantt chart with task bars, milestones, dependency arrows, today marker, weekend shading, % complete, light + dark, and a compact task list."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'SVG', 'Schedule', 'A11y', 'Theme-aware', 'Zero-dep']}
	codeExplanation="Each row describes one job, who owns it and what it needs. On narrow screens the plan starts as a list. Switch to the timeline to follow the arrows. Diamonds mark milestones."
>
	{#snippet demo()}
		<div class="g-demo">
			<section class="g-section" bind:clientWidth={width}>
				<header>
					<h4>Christmas dinner, one oven</h4>
					<p>A fictional plan for nine people and eight chairs. Pick a job to find out what could go wrong.</p>
				</header>
				<Gantt tasks={dinner} dayWidth={Math.max(44, Math.floor((width - 222) / 7))} rowHeight={52} endDate="2026-12-26"
					ariaLabel="Christmas dinner" onTaskClick={task => lastClicked = task} />
				<p class="g-state" role="status">
					{#if lastClicked}<strong>{lastClicked.name}.</strong> {notes[lastClicked.id]}
					{:else}What happens if Dad forgets to turn the oven on?{/if}
				</p>
			</section>

			<section class="g-section">
				<header>
					<h4>Try a longer plan</h4>
					<p>Change the timeline settings or switch to the task list to read the dates.</p>
				</header>
				<DatabaseStatus usingDatabase={data.gantt.usingDatabase} source={data.gantt.source} message={data.gantt.message} />
				<div class="g-controls" role="group" aria-label="Gantt playground controls">
					<label>
						Day width
						<input type="range" min="18" max="64" step="2" bind:value={dayWidth} />
						<output>{dayWidth}px</output>
					</label>
					<label>
						<input type="checkbox" bind:checked={showWeekends} /> Weekend shading
					</label>
					<label>
						<input type="checkbox" bind:checked={showToday} /> Today marker
					</label>
					<label>
						<input type="checkbox" bind:checked={showDeps} /> Dependency arrows
					</label>
					<label>
						<input type="checkbox" bind:checked={showProgress} /> Progress overlay
					</label>
				</div>
				<div class="g-stage">
					<Gantt
						tasks={tasks}
						{dayWidth}
						showWeekends={showWeekends}
						showToday={showToday}
						showDependencies={showDeps}
						showProgress={showProgress}
					/>
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table class="cp-api-table">
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>tasks</code></td><td><code>GanttTask[]</code></td><td>required</td><td>Rows in display order.</td></tr>
				<tr><td><code>startDate</code></td><td><code>string | Date</code></td><td><code>min(task.start)</code></td><td>Earliest date the chart covers.</td></tr>
				<tr><td><code>endDate</code></td><td><code>string | Date</code></td><td><code>max(task.end)</code></td><td>Latest date the chart covers.</td></tr>
				<tr><td><code>dayWidth</code></td><td><code>number</code></td><td><code>32</code></td><td>Pixels per day on the timeline.</td></tr>
				<tr><td><code>rowHeight</code></td><td><code>number</code></td><td><code>36</code></td><td>Pixel height of a task row.</td></tr>
				<tr><td><code>labelWidth</code></td><td><code>number</code></td><td><code>220</code></td><td>Pixel width of the labels column.</td></tr>
				<tr><td><code>showWeekends</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Shade Saturdays and Sundays.</td></tr>
				<tr><td><code>showToday</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Vertical line + label at today.</td></tr>
				<tr><td><code>showDependencies</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Render finish→start arrows.</td></tr>
				<tr><td><code>showProgress</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Overlay percent-complete shading.</td></tr>
				<tr><td><code>dateFormat</code></td><td><code>'short' | 'long' | (d) => string</code></td><td><code>'short'</code></td><td>Task dates and summary format.</td></tr>
				<tr><td><code>onTaskClick</code></td><td><code>(task) => void</code></td><td>—</td><td>Receives the clicked task.</td></tr>
				<tr><td><code>ariaLabel</code></td><td><code>string</code></td><td><code>'Gantt chart'</code></td><td>Wrapper aria-label.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.g-demo {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}
	.g-section header {
		margin-bottom: 0.75rem;
	}
	.g-section h4 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.g-section p {
		margin: 0.25rem 0 0;
		font-size: 0.875rem;
		color: var(--fg-2);
	}
	.g-stage {
		container-type: inline-size;
	}
	.g-section .g-state { margin: 0.9rem 0 0; min-height: 3em; }
	.g-section:first-child h4 { font: 500 clamp(1.65rem, 4vw, 2.5rem)/1.1 Georgia, serif; text-transform: none; letter-spacing: -0.03em; }
	.g-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.25rem;
		padding: 0.75rem 1rem;
		margin-bottom: 0.75rem;
		border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
		border-radius: 0.5rem;
		background: color-mix(in srgb, currentColor 4%, transparent);
		font-size: 0.875rem;
	}
	.g-controls label {
		display: inline-flex; flex-wrap: wrap; min-width: 0;
		align-items: center;
		gap: 0.5rem;
	}
	.g-controls output {
		font-variant-numeric: tabular-nums;
		min-width: 3.5rem;
	}
	.cp-api-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.875rem;
	}
	.cp-api-table th,
	.cp-api-table td {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent);
		text-align: left;
		vertical-align: top;
	}
	.cp-api-table th {
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		font-size: 0.75rem;
	}
	.cp-api-table code {
		font-size: 0.8125rem;
	}
</style>
