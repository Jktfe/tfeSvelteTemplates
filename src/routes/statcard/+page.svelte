<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import StatCard from '$lib/components/StatCard.svelte';
	import CountUp from '$lib/components/CountUp.svelte';

	const shell = catalogShellPropsForSlug('/statcard')!;

	// A tin of biscuits, for watching a card change.
	let biscuits = $state(20);
	const eaten = $derived(`${Math.round((biscuits - 20) * 5)}%`);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Dashboard', 'Accessible']}
	codeExplanation="Give StatCard a title, a value and a change such as '8.2%' or '-3'. It reads the direction from the minus sign, and good='down' says that falling is the good news. The arrow and the mark mean colour never has to carry that alone."
>
	{#snippet demo()}
		<div class="sc-stack">
			<section class="sc-section">
				<h3 class="sc-h3">The biscuit tin</h3>
				<div class="sc-grid">
					<StatCard title="Biscuits left" value={biscuits} delta={eaten} deltaLabel="since you arrived" />
					<StatCard title="Biscuits inside you" value={20 - biscuits} delta={biscuits < 20 ? `+${20 - biscuits}` : '0'} deltaLabel="since you arrived" />
				</div>
				<!-- aria-disabled, as a disabled button would drop the keyboard. -->
				<p class="sc-actions">
					<button type="button" aria-disabled={biscuits === 0} onclick={() => (biscuits = Math.max(0, biscuits - 1))}>Eat a biscuit</button>
					<button type="button" onclick={() => (biscuits = 20)}>Refill the tin</button>
				</p>
			</section>

			<section class="sc-section">
				<h3 class="sc-h3">Good news depends on who you ask</h3>
				<div class="sc-grid">
					<StatCard title="Crumbs on the sofa" value={1204} delta="-12%" deltaLabel="says the sofa" good="down" />
					<StatCard title="Crumbs on the sofa" value={1204} delta="-12%" deltaLabel="says the dog" />
					<StatCard title="Cat's opinion of you" value="Low" delta="0%" deltaLabel="since breakfast" />
					<StatCard title="Socks without a partner" value={7} delta="new" deltaLabel="this wash" />
				</div>
			</section>

			<section class="sc-section">
				<h3 class="sc-h3">Counting up, with CountUp</h3>
				<div class="sc-grid">
					<StatCard title="Cups of tea this year" delta="+340" deltaLabel="on last year">
						<CountUp value={2480} />
					</StatCard>
				</div>
			</section>

			<section class="sc-section">
				<h3 class="sc-h3">Any size: it follows font-size</h3>
				<div class="sc-grid">
					<div style="font-size: 0.8rem"><StatCard title="Small" value={1200} delta="3%" /></div>
					<div style="font-size: 1.4rem"><StatCard title="Large" value={124500} delta="14%" /></div>
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>title</code></td><td><code>string</code></td><td>required</td><td>What the number is.</td></tr>
				<tr><td><code>value</code></td><td><code>string | number</code></td><td><code>''</code></td><td>A number gets commas; text is shown as written.</td></tr>
				<tr><td><code>delta</code></td><td><code>string | number | null</code></td><td>none</td><td>The change, such as <code>8.2%</code> or <code>-3</code>.</td></tr>
				<tr><td><code>deltaLabel</code></td><td><code>string</code></td><td><code>''</code></td><td>Words after the change.</td></tr>
				<tr><td><code>good</code></td><td><code>'up' | 'down'</code></td><td><code>'up'</code></td><td>Which way is good news.</td></tr>
				<tr><td><code>locale</code></td><td><code>string</code></td><td><code>'en-GB'</code></td><td>Whose commas and full stops to use.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>none</td><td>Shown in place of <code>value</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sc-stack { display: grid; gap: 16px; }
	.sc-section { display: grid; gap: 10px; }
	.sc-h3 {
		margin: 0;
		font: 500 11px var(--font-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
	}
	.sc-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr));
		gap: 12px;
		align-items: start;
	}
	.sc-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; }
	.sc-actions button {
		min-height: 44px;
		padding: 0 16px;
		font: inherit;
		color: inherit;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		cursor: pointer;
	}
	.sc-actions button[aria-disabled='true'] { opacity: 0.6; cursor: default; }
</style>
