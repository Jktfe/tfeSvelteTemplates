<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import TickerTape from '$lib/components/TickerTape.svelte';

	const shell = catalogShellPropsForSlug('/tickertape')!;

	let biscuits = $state(12);
	let socks = $state(14);
	let patience = $state(80);

	const kitchen = $derived([
		{ label: 'Biscuits', value: `${biscuits} left`, change: Math.round((biscuits / 20) * 100 - 100) },
		{ label: 'Odd socks', value: socks, change: Math.round((socks / 9) * 100 - 100) },
		{ label: 'Patience', value: `${patience}%`, change: patience - 100 },
		{ label: 'Tea', value: 'going cold', change: -31 },
		{ label: 'Washing-up', value: 'a tower', change: 400 },
		{ label: 'Clean mugs', value: 1, change: -90 },
		{ label: "Dad's jokes", value: 'the usual', change: 0 }
	]);

	const news = [
		{ label: 'Breaking:', value: 'a plate. Nobody saw anything' },
		{ label: 'Weather:', value: 'yes' },
		{ label: 'Local cat', value: 'denies everything' },
		{ label: 'Travel:', value: 'the good chair is taken' },
		{ label: 'Sport:', value: 'Mum wins at cards again' },
		{ label: 'Missing gnome', value: 'sends another postcard', href: '/infinitecardslider' }
	];

	const codeExplanation =
		"The list is there twice, end to end, and CSS slides both along by exactly one list. At that moment the second copy is standing where the first one started, so it can jump back without anyone noticing. When a value changes, Svelte draws it afresh, and that sets off a short CSS animation that lights it up.";
</script>

<svelte:head>
	<title>TickerTape — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Live values', 'Marquee']} {codeExplanation}>
	{#snippet demo()}
		<div class="ttd">
			<section>
				<h3>The kitchen stock exchange</h3>
				<TickerTape items={kitchen} label="Kitchen prices" />
				<div class="trades">
					<button type="button" disabled={!biscuits} onclick={() => biscuits--}>Eat a biscuit</button>
					<button type="button" onclick={() => socks++}>Do the washing</button>
					<button type="button" disabled={!patience} onclick={() => (patience -= 10)}>Ask "are we there yet?"</button>
				</div>
			</section>

			<section class="news">
				<h3>News from our house</h3>
				<TickerTape items={news} label="House news" seconds={30} />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>TickerItem[]</code></td><td>required</td><td>What's on the board. Each has a <code>label</code>, and can have a <code>value</code>, a <code>change</code> and an <code>href</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Ticker'</code></td><td>What the board is showing, for screen readers.</td></tr>
				<tr><td><code>seconds</code></td><td><code>number</code></td><td>4 for each item</td><td>How long one lap takes.</td></tr>
				<tr><td><code>--ticker-value</code></td><td>CSS</td><td><code>#fbbf24</code></td><td>The colour of the values. Set it on whatever the board is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ttd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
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

	.trades {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.trades button {
		padding: 0.625rem 1.125rem;
		border: 1px solid;
		border-radius: 2rem;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.trades button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.news {
		--ticker-value: #7dd3fc;
	}
</style>
