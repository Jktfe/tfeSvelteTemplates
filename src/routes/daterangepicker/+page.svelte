<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import DateRangePicker, { type DateRange } from '$lib/components/DateRangePicker.svelte';

	const shell = catalogShellPropsForSlug('/daterangepicker')!;

	const dayFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv');

	let visit = $state<DateRange>({ start: dayFromNow(3), end: dayFromNow(6) });
	const nights = $derived(visit.start && visit.end ? (Date.parse(visit.end) - Date.parse(visit.start)) / 86_400_000 : -1);
	const verdict = $derived.by(() => {
		if (nights < 0) return 'And when is she leaving?';
		if (nights === 0) return "Just for the day. She'll still bring a suitcase.";
		if (nights === 1) return 'One night. We can do this.';
		if (nights < 5) return `${nights} nights. Hide the good biscuits.`;
		if (nights < 12) return `${nights} nights. She's bringing her own kettle.`;
		return `${nights} nights. That isn't a visit. She lives here now.`;
	});

	const codeExplanation =
		"Every day is kept as text, such as '2026-06-15', so finding the days in between is as easy as comparing words. Each month is a table. After you choose the first day, pointing at another one lights up all the days up to it.";
</script>

<svelte:head>
	<title>DateRangePicker — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Form', 'Calendar', 'Range']} {codeExplanation}>
	{#snippet demo()}
		<section class="visit">
			<h3>Grandma is coming to stay</h3>
			<DateRangePicker bind:value={visit} name="visit" min={dayFromNow(0)} label="Grandma's visit" />
			<p role="status">{verdict}</p>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>value</code></td><td><code>DateRange</code></td><td>nothing chosen</td><td>The <code>start</code> and <code>end</code>, such as <code>'2026-06-15'</code>, or <code>null</code>. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Dates'</code></td><td>What the days are for, for screen readers.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>What to call the days in a form. With <code>name="stay"</code>, they’re sent as <code>stay-start</code> and <code>stay-end</code>.</td></tr>
				<tr><td><code>min</code>, <code>max</code></td><td><code>string</code></td><td>no limit</td><td>The first and last days people can choose.</td></tr>
				<tr><td><code>locale</code></td><td><code>string</code></td><td><code>'en-GB'</code></td><td>The language, and where the week starts.</td></tr>
				<tr><td><code>--date-color</code></td><td>CSS</td><td>indigo</td><td>The colour of the chosen days. Set it on whatever the picker is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.visit {
		color: var(--fg-1);
	}

	h3 {
		margin: 0 0 1rem;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
	[role='status'] {
		min-height: 1.5em;
		margin: 1rem 0 0;
		font-size: 1.25rem;
		font-weight: 600;
	}
</style>
