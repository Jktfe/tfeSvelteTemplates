<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import CountUp from '$lib/components/CountUp.svelte';

	const shell = catalogShellPropsForSlug('/countup')!;

	const pounds = { style: 'currency', currency: 'GBP' } as const;

	let jar = $state(12.4);
	let duration = $state(1800);
	let nights = $state(0);

	const codeExplanation =
		"The final number is on the page from the start, so it's there for screen readers, for copying, and for anyone without JavaScript. While it counts, that number turns see-through and keeps the space, and the changing one sits on top. Nothing around it moves. Svelte's Tween does the counting, and the browser's own Intl.NumberFormat adds the commas, currency signs and decimals.";
</script>

<svelte:head>
	<title>CountUp — TFE / Svelte Templates</title>
	<meta name="description" content="A number that counts up when you scroll to it, and counts again when it changes." />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Numbers', 'Intl', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="cud">
			<section>
				<h3>The honey report</h3>
				<dl class="cud-report">
					<!-- A bee, flying off the top of the page. -->
					<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M14 30c0-8 7-13 16-13s17 5 17 13-8 13-17 13-16-5-16-13ZM24 18c-3 7-3 17 0 24M32 17c3 8 3 18 0 26M40 20c2 6 2 14 0 20M47 30l5 0M14 27a6 6 0 1 1-7 5q1-4 7-5M9 26Q7 20 3 20M12 25q0-6-3-8M28 17C20 12 18 5 23 3s10 5 9 14C36 8 43 3 47 6s-2 10-11 12M57 24q3-4 0-8t2-9" /></svg>
					<div>
						<dt>Bees</dt>
						<dd><CountUp value={42857} /></dd>
					</div>
					<div>
						<dt>Honey sold</dt>
						<dd><CountUp value={15260} format={{ ...pounds, maximumFractionDigits: 0 }} /></dd>
					</div>
					<div>
						<dt>Happy flowers</dt>
						<dd><CountUp value={0.998} format={{ style: 'percent', maximumFractionDigits: 1 }} /></dd>
					</div>
					<div>
						<dt>Stings</dt>
						<dd><CountUp value={3} /></dd>
					</div>
				</dl>
			</section>

			<section>
				<h3>The holiday jar</h3>
				<p class="cud-big"><CountUp value={jar} format={pounds} {duration} /></p>
				<div class="cud-controls">
					<button type="button" onclick={() => (jar += 5)}>Put in £5</button>
					<button type="button" onclick={() => (jar += 250)}>Find £250 in a coat</button>
					<button type="button" onclick={() => (jar = 0)}>Go on holiday</button>
					<label>Time to count: {duration}ms <input type="range" min="200" max="5000" step="100" bind:value={duration} /></label>
				</div>
			</section>

			<section>
				<h3>Sheep still awake</h3>
				{#key nights}
					<p class="cud-big"><CountUp from={500} value={0} duration={4000} /></p>
				{/key}
				<button type="button" onclick={() => nights++}>Wake them up</button>
			</section>

			<section>
				<h3>Everyone writes numbers their own way</h3>
				<ul>
					<li><span>Britain</span> <CountUp value={1234567.89} format={{ style: 'currency', currency: 'EUR' }} /></li>
					<li><span>Germany</span> <CountUp value={1234567.89} format={{ style: 'currency', currency: 'EUR' }} locale="de-DE" /></li>
					<li><span>India</span> <CountUp value={1234567.89} format={{ style: 'currency', currency: 'EUR' }} locale="en-IN" /></li>
				</ul>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>value</code></td>
					<td><code>number</code></td>
					<td>required</td>
					<td>The number to end on. If it changes, it counts to the new one.</td>
				</tr>
				<tr>
					<td><code>from</code></td>
					<td><code>number</code></td>
					<td><code>0</code></td>
					<td>The number to start from. To count down, make it bigger than <code>value</code>.</td>
				</tr>
				<tr>
					<td><code>duration</code></td>
					<td><code>number</code></td>
					<td><code>1800</code></td>
					<td>How long the count takes, in milliseconds.</td>
				</tr>
				<tr>
					<td><code>format</code></td>
					<td><code>Intl.NumberFormatOptions</code></td>
					<td>—</td>
					<td>How to write the number, such as a currency or a percentage.</td>
				</tr>
				<tr>
					<td><code>locale</code></td>
					<td><code>string</code></td>
					<td><code>'en-GB'</code></td>
					<td>Whose commas and full stops to use.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.cud {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	section > * {
		margin: 0 0 1rem;
	}

	h3 {
		font: 400 1.5rem/1.25 Georgia, serif;
	}

	.cud-report {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(7.5rem, 100%), 1fr));
		gap: 1.5rem 1rem;
		padding: clamp(1rem, 5%, 2rem);
		position: relative;
		border-radius: 0.5rem;
		background: #10151f;
		color: #f4f1ea;
	}

	.cud-report svg {
		position: absolute;
		right: 1.25rem;
		bottom: 1rem;
		width: 4.5rem;
		fill: none;
		stroke: #d9b45b;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	dt {
		font-size: 0.875rem;
	}

	dd {
		margin: 0;
		color: #d9b45b;
		font-size: clamp(1.75rem, 5vw, 2.25rem);
		font-weight: 700;
	}

	.cud-big {
		font-size: clamp(2.5rem, 12vw, 4.5rem);
		font-weight: 700;
		line-height: 1.1;
	}

	.cud-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		accent-color: #a87b2d;
	}

	label {
		display: grid;
		gap: 0.375rem;
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	button {
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid #a87b2d;
		outline-offset: 3px;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--border);
		font-size: 1.25rem;
	}

	li > span:first-child {
		color: var(--fg-2);
		font-size: 1rem;
	}
</style>
