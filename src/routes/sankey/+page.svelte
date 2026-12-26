<!-- The Sankey demo: a Sunday that went wrong, and 40 biscuits that went missing. -->
<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ExpandableSankey, { type SankeyLink, type SankeyNode } from '$lib/components/ExpandableSankey.svelte';

	const shell = catalogShellPropsForSlug('/sankey')!;

	const sunday: SankeyNode[] = [
		{ id: 'sunday', label: 'Sunday' },
		{ id: 'asleep', label: 'Asleep', color: '#64748b' },
		{ id: 'phone', label: 'On my phone', color: '#d6409f' },
		{ id: 'dogs', label: 'Videos of dogs', parent: 'phone' },
		{ id: 'boilers', label: 'Reading about boilers', parent: 'phone' },
		{ id: 'house', label: 'Round the house', color: '#0f8a7e' },
		{ id: 'cooking', label: 'Cooking', parent: 'house' },
		{ id: 'fridge', label: 'Looking in the fridge', parent: 'house' },
		{ id: 'glasses', label: 'Looking for my glasses', parent: 'house' },
		{ id: 'desk', label: 'At my desk', color: '#c26a0c', expanded: true },
		{ id: 'tidying', label: 'Tidying the desk', parent: 'desk' },
		{ id: 'writing', label: 'Writing', parent: 'desk' },
		{ id: 'needed', label: 'Needed it', color: '#64748b' },
		{ id: 'worth', label: 'Worth it', color: '#3f8f3f' },
		{ id: 'gone', label: 'No idea', color: '#c8453b' },
		{ id: 'novel', label: 'My novel', color: '#7c5cdb' }
	];
	// In minutes.
	const sundayLinks: SankeyLink[] = [
		{ source: 'sunday', target: 'asleep', value: 570 },
		{ source: 'asleep', target: 'needed', value: 480 },
		{ source: 'asleep', target: 'gone', value: 90 },
		{ source: 'sunday', target: 'dogs', value: 160 },
		{ source: 'dogs', target: 'worth', value: 100 },
		{ source: 'dogs', target: 'gone', value: 60 },
		{ source: 'sunday', target: 'boilers', value: 85 },
		{ source: 'boilers', target: 'gone', value: 85 },
		{ source: 'sunday', target: 'cooking', value: 150 },
		{ source: 'cooking', target: 'needed', value: 60 },
		{ source: 'cooking', target: 'worth', value: 90 },
		{ source: 'sunday', target: 'fridge', value: 45 },
		{ source: 'fridge', target: 'gone', value: 45 },
		{ source: 'sunday', target: 'glasses', value: 70 },
		{ source: 'glasses', target: 'gone', value: 70 },
		{ source: 'sunday', target: 'tidying', value: 320 },
		{ source: 'tidying', target: 'worth', value: 120 },
		{ source: 'tidying', target: 'gone', value: 200 },
		{ source: 'sunday', target: 'writing', value: 40 },
		{ source: 'writing', target: 'novel', value: 40 }
	];

	function time(minutes: number) {
		const [hours, left] = [Math.floor(minutes / 60), minutes % 60];
		return [hours && `${hours}h`, left && `${left}m`].filter(Boolean).join(' ') || '0m';
	}

	const biscuits: SankeyNode[] = [
		{ id: 'baked', label: 'Baked' },
		{ id: 'tin', label: 'The tin' },
		{ id: 'elevenses', label: 'Elevenses' },
		{ id: 'school', label: 'After school', color: '#0f8a7e' },
		{ id: 'midnight', label: 'After midnight' },
		{ id: 'grandad', label: 'Grandad' },
		{ id: 'children', label: 'The children', color: '#0f8a7e' },
		{ id: 'ada', label: 'Ada', parent: 'children' },
		{ id: 'felix', label: 'Felix', parent: 'children' },
		{ id: 'dog', label: 'The dog', color: '#c26a0c' },
		{ id: 'nobody', label: 'Nobody, apparently', color: '#c8453b' }
	];
	const biscuitLinks: SankeyLink[] = [
		{ source: 'baked', target: 'tin', value: 34 },
		{ source: 'baked', target: 'dog', value: 6 },
		{ source: 'tin', target: 'elevenses', value: 9 },
		{ source: 'tin', target: 'school', value: 12 },
		{ source: 'tin', target: 'midnight', value: 13 },
		{ source: 'elevenses', target: 'grandad', value: 8 },
		{ source: 'elevenses', target: 'dog', value: 1 },
		{ source: 'school', target: 'ada', value: 7 },
		{ source: 'school', target: 'felix', value: 5 },
		{ source: 'midnight', target: 'nobody', value: 13 }
	];

	const codeExplanation =
		"It's a nested list, with a real button for every box that opens. When there's room, a container query lifts the same rows into columns, and an SVG behind them draws the bands. You only give it the smallest amounts: a closed box adds up whatever's inside it, so the totals can't disagree. Nothing measures the page, so it's right before any script runs.";
</script>

<svelte:head>
	<title>Sankey — TFE / Svelte Templates</title>
	<meta name="description" content="Shows where your time or money went. Press a box to see inside it. On a phone it becomes a list. Nothing to install." />
</svelte:head>

<ComponentPageShell {...shell.props} {codeExplanation} tags={['Svelte 5', 'Diagram', 'Hierarchical', 'Zero dependencies', 'Accessible']}>
	{#snippet demo()}
		<section>
			<h3>Where did Sunday go?</h3>
			<p>All I’d planned to do was write my novel. Press <strong>On my phone</strong>, if you must.</p>
			<ExpandableSankey nodes={sunday} links={sundayLinks} format={time} label="Where did Sunday go?" />
		</section>

		<section>
			<h3>Who ate the biscuits?</h3>
			<p>Forty were baked this morning. These go through three pairs of hands, not one.</p>
			<ExpandableSankey nodes={biscuits} links={biscuitLinks} label="Who ate the biscuits?" height={300} />
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr><td><code>nodes</code></td><td><code>SankeyNode[]</code></td><td>required</td><td>The boxes, drawn in this order from the top: <code>{'{ id, label, parent?, expanded?, color? }'}</code>. A box with a <code>parent</code> is inside that one.</td></tr>
				<tr><td><code>links</code></td><td><code>SankeyLink[]</code></td><td>required</td><td>How much goes from one box to another: <code>{'{ source, target, value }'}</code>. Only give the smallest amounts.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td>required</td><td>What it’s about. Screen readers say it.</td></tr>
				<tr><td><code>format</code></td><td><code>(value) => string</code></td><td><code>1,234</code></td><td>Turns a number into words, such as £20 or 2h 40m.</td></tr>
				<tr><td><code>height</code></td><td><code>number</code></td><td><code>400</code></td><td>Roughly how tall the diagram is, in pixels. It grows as people open boxes.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	section + section {
		margin-top: 3rem;
	}
	h3 {
		margin: 0;
	}
	p {
		margin: 0.25rem 0 1.25rem;
	}
</style>
