<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SplitFlap from '$lib/components/SplitFlap.svelte';

	const shell = catalogShellPropsForSlug('/splitflap')!;

	const trains = [
		{ time: '09:15', to: 'PARIS', platform: '4' },
		{ time: '10:02', to: 'THE MOON', platform: '9' },
		{ time: '11:40', to: 'VENICE', platform: '12' },
		{ time: '12:07', to: 'NARNIA', platform: '3' },
		{ time: '13:33', to: 'BACK HOME', platform: '1' }
	];
	let next = $state(0);
	const train = $derived(trains[next % trains.length]);

	let time = $state('12:00:00');
	let words = $state('HELLO');
	let flipTime = $state(90);
	let count = $state(0);

	$effect(() => {
		const tick = () => (time = new Date().toLocaleTimeString('en-GB'));
		tick();
		const timer = setInterval(tick, 1000);
		return () => clearInterval(timer);
	});

	const codeExplanation =
		"Each flap is a small SVG holding four half letters. Two stay still: the top of the new letter, and the bottom of the old one. The other two move: the old top half falls, then the new bottom half lands. CSS does the flipping, and a short timer picks each next letter. Because the flaps are drawings, they shrink to fit a narrow screen. The real words sit beside them as ordinary text, for screen readers and for copying.";
</script>

<svelte:head>
	<title>SplitFlap — TFE / Svelte Templates</title>
	<meta name="description" content="A station departures board whose letters flip round when the words change." />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'SVG', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="sfd">
			<section>
				<h3>Departures</h3>
				<dl class="sfd-board">
					<div>
						<dt>Time</dt>
						<dd><SplitFlap value={train.time} /></dd>
					</div>
					<div>
						<dt>Platform</dt>
						<dd><SplitFlap value={train.platform.padStart(2)} /></dd>
					</div>
					<div class="sfd-to">
						<dt>To</dt>
						<dd><SplitFlap value={train.to.padEnd(9)} /></dd>
					</div>
				</dl>
				<button type="button" onclick={() => next++}>Next train</button>
			</section>

			<section>
				<h3>Station clock</h3>
				<p class="sfd-clock"><SplitFlap value={time} /></p>
			</section>

			<section>
				<h3>Your own words</h3>
				<p class="sfd-words"><SplitFlap value={words.padEnd(12)} {flipTime} /></p>
				<div class="sfd-controls">
					<label>Words <input type="text" maxlength="12" bind:value={words} /></label>
					<label>Time on each flip: {flipTime}ms <input type="range" min="40" max="400" step="10" bind:value={flipTime} /></label>
				</div>
			</section>

			<section>
				<h3>Biscuits eaten today</h3>
				<p class="sfd-count"><SplitFlap value={String(count).padStart(3, '0')} /></p>
				<button type="button" onclick={() => count++}>Have another</button>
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
					<td><code>string</code></td>
					<td>required</td>
					<td>The words on the board. Letters are shown as capitals.</td>
				</tr>
				<tr>
					<td><code>flipTime</code></td>
					<td><code>number</code></td>
					<td><code>90</code></td>
					<td>How long each flip takes, in milliseconds.</td>
				</tr>
			</tbody>
		</table>
		<p>Set the colours with <code>--flap-color</code> and <code>--flap-text</code>. The size follows <code>font-size</code>.</p>
	{/snippet}
</ComponentPageShell>

<style>
	.sfd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	section > * {
		margin: 0 0 1rem;
	}

	/* Station boards are dark, whatever the page's theme. */
	.sfd-board {
		display: grid;
		/* Two columns, or one when space is tight, so the letters stay big. The 40% stops a third fitting. */
		grid-template-columns: repeat(auto-fit, minmax(min(max(9rem, 40%), 100%), 1fr));
		gap: 1.25rem;
		padding: clamp(0.25rem, 5%, 2rem);
		border-radius: 0.75rem;
		background: #101216;
		color: #ffc53d;
		font-size: clamp(2.5rem, 8vw, 4rem);
		line-height: 1;
		--flap-color: #262a33;
		--flap-text: #ffc53d;
	}

	.sfd-to {
		grid-column: 1 / -1;
	}

	dt {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
	}

	dd {
		margin: 0;
	}

	.sfd-clock,
	.sfd-words,
	.sfd-count {
		font-size: clamp(2.5rem, 8vw, 4rem);
		line-height: 1;
	}

	.sfd-count {
		--flap-color: #7c2d12;
		--flap-text: #ffedd5;
	}

	.sfd-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
	}

	label {
		display: grid;
		gap: 0.375rem;
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	input[type='text'],
	button {
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 1rem;
	}

	button {
		cursor: pointer;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
</style>
