<script lang="ts">
	import CalendarHeatmap from '$lib/components/CalendarHeatmap.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { PageData } from './$types';

	const shell = catalogShellPropsForSlug('/calendarheatmap')!;
	let { data }: { data: PageData } = $props();

	const schemes = [
		{ name: 'Catnip', high: 'light-dark(#166642, #65deab)' },
		{ name: 'Sofa velvet', high: 'light-dark(#b22026, #ff8478)' },
		{ name: 'Fish bowl', high: 'light-dark(#0369a1, #66c8ff)' },
		{ name: 'Ginger tom', high: 'light-dark(#b3530d, #ffb44c)' }
	];
	let scheme = $state(schemes[0]);

	// Use the sample counts only for the story. Connected calendars keep their own meaning.
	const counts = $derived(data.usingDatabase ? data.calendarData :
		data.calendarData.slice(0, -3).concat([
			{ ...data.calendarData.at(-2)!, value: 0 },
			{ ...data.calendarData.at(-1)!, value: 23 }
		]));
	const end = $derived(counts.at(-1)?.date);
	const endDate = $derived(end ? new Date(end + 'T12:00:00') : undefined);
	function requests(date: string, count: number) {
		const day = new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { dateStyle: 'medium' });
		return count === 0 ? `${day} · Pickle stayed in.` :
			`${day} · Pickle asked to come in ${count === 1 ? 'once' : count + ' times'}.`;
	}

	const codeExplanation =
		'One colour scale covers the whole range. Narrow calendars show a month at a time. Pick a date to see its count, or use the arrow keys to explore.';
</script>

<svelte:head>
	<title>CalendarHeatmap — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} {codeExplanation} tags={['Svelte 5', 'CSS grid', 'Keyboard', 'Zero deps']}>
	{#snippet demo()}
		<section class="log">
			{#if data.usingDatabase}
				<h3>When were you busiest?</h3>
				{#if data.stats}<p>{data.stats.totalActivity.toLocaleString()} contributions across {data.stats.totalDays} active days.</p>{/if}
			{:else}
				<h3>How often did Pickle ask to come in?</h3>
				<p>A made-up year at the back door. Pickle has a cat flap. Pickle prefers staff.</p>
			{/if}
			<CalendarHeatmap data={counts} {endDate} colorHigh={scheme.high}
				tooltipFormatter={data.usingDatabase ? undefined : requests} />
			{#if !data.usingDatabase}
				<p class="note">Stripes mean we were away. A zero means we were home and so was the cat.</p>
			{/if}
			<div class="schemes" role="group" aria-label="Colour scheme">
				{#each schemes as option (option.name)}
					<button type="button" aria-pressed={scheme.name === option.name} onclick={() => scheme = option}>
						<i style:background={option.high}></i>{option.name}
					</button>
				{/each}
			</div>
		</section>
	{/snippet}
	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>How to use it</th></tr></thead>
			<tbody>
				<tr><td>data</td><td>Daily counts with dates written as YYYY-MM-DD. Leave a date out for missing data.</td></tr>
				<tr><td>startDate, endDate</td><td>Local dates, both included. Defaults to 365 days ending today.</td></tr>
				<tr><td>colorLow, colorHigh, levels</td><td>The two ends of the scale and the number of shades.</td></tr>
				<tr><td>showLegend, showWeekLabels, showMonthLabels</td><td>Show the key, weekday labels or year headings.</td></tr>
				<tr><td>tooltipFormatter</td><td>Write the message below the calendar for a recorded date and count.</td></tr>
				<tr><td>onCellClick</td><td>Receive the date and count when someone chooses a recorded day.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.log { width: 100%; min-width: 0; text-align: center; }
	h3 { margin: 0; font-size: 1.25rem; text-wrap: balance; }
	p { font-size: 0.95rem; margin: 0.5rem auto 1.5rem; text-wrap: pretty; }
	.note { margin: 1rem auto; font-size: 0.85rem; }
	.schemes { margin-top: 1rem; display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
	button {
		display: inline-flex;
		gap: 8px;
		align-items: center;
		border: 1px solid var(--cp-border, #888);
		border-radius: 24px;
		padding: 0 12px;
		min-height: 44px;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	button[aria-pressed=true] { border-color: currentColor; box-shadow: inset 0 0 0 1px; }
	i { width: 12px; height: 12px; border-radius: 50%; }
</style>
