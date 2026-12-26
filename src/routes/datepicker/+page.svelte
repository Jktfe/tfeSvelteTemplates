<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import DatePicker from '$lib/components/DatePicker.svelte';

	const shell = catalogShellPropsForSlug('/datepicker')!;

	const dayFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv');
	const tomorrow = dayFromNow(1);

	let gym = $state('');
	const wait = $derived(gym ? Math.round((Date.parse(gym) - Date.parse(dayFromNow(0))) / 86_400_000) : 0);
	const verdict = $derived.by(() => {
		if (!gym) return 'Not today, obviously.';
		if (wait === 1) return 'Tomorrow! You say that every day.';
		if (wait < 14) return `${wait} days. Plenty of time to buy the shoes.`;
		if (wait < 100) return `${wait} days of not going to the gym. Lovely.`;
		return `${wait} days. By then, you'll need new shoes.`;
	});

	let french = $state('');

	const codeExplanation =
		"Every day is kept as text, such as '2026-06-15', so putting days in order is as easy as comparing words. The calendar is a table inside a dialog, and the browser looks after Escape and keeping it on top. It knows the names of the months and days in every language, too.";
</script>

<svelte:head>
	<title>DatePicker — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Form', 'Calendar', 'Dialog']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="gym">
				<h3>I'll start going to the gym on…</h3>
				<DatePicker bind:value={gym} name="gym" min={tomorrow} label="Start going to the gym" />
				<p role="status">{verdict}</p>
			</section>

			<section>
				<h3>The same promise, in French</h3>
				<DatePicker bind:value={french} min={tomorrow} locale="fr-FR" label="Le sport" placeholder="Un jour, peut-être" />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>value</code></td><td><code>string</code></td><td><code>''</code></td><td>The chosen day, such as <code>'2026-06-15'</code>. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Date'</code></td><td>What the day is for. Screen readers say it before the day.</td></tr>
				<tr><td><code>placeholder</code></td><td><code>string</code></td><td><code>'Choose a day'</code></td><td>What the button says before a day is chosen.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>What to call the day in a form.</td></tr>
				<tr><td><code>min</code>, <code>max</code></td><td><code>string</code></td><td>no limit</td><td>The first and last days people can choose.</td></tr>
				<tr><td><code>locale</code></td><td><code>string</code></td><td><code>'en-GB'</code></td><td>The language, and where the week starts.</td></tr>
				<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Stops the button from opening the calendar.</td></tr>
				<tr><td><code>--date-color</code></td><td>CSS</td><td>indigo</td><td>The colour of the chosen day. Set it on whatever the picker is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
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
