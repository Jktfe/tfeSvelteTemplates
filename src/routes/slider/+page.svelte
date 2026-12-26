<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Slider from '$lib/components/Slider.svelte';

	const shell = catalogShellPropsForSlug('/slider')!;

	let custard = $state(30);
	const verdict = $derived(
		custard === 0
			? 'None, thank you.'
			: custard < 20
				? 'A polite drizzle.'
				: custard < 45
					? 'A sensible helping.'
					: custard < 70
						? 'Somebody likes custard.'
						: custard < 90
							? 'The pudding is now an island.'
							: 'Has anybody seen the pudding?'
	);
	let ordered = $state('');
	function order(event: SubmitEvent) {
		event.preventDefault();
		ordered = `custard=${new FormData(event.currentTarget as HTMLFormElement).get('custard')}`;
	}

	let gravity = $state(1);
	let hue = $state(42);

	const codeExplanation =
		'This is an ordinary range input with its own line and handle removed. The line is drawn behind it, coloured in as far as the handle, and the browser does everything else: dragging, arrow keys, forms and screen readers. When a finger lands on it but only wants to scroll the page, it goes back to where it was.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Keyboard', 'Touch', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<form class="pudding" onsubmit={order} onreset={() => (ordered = '')}>
				<div class="table" aria-hidden="true">
					<svg viewBox="0 0 160 112">
						<clipPath id="bowl"><path d="M20 34h120c0 38-24 60-60 60s-60-22-60-60" /></clipPath>
						<!-- The pudding, with a cherry on top. -->
						<path d="M52 86c-4-30 6-50 28-50s32 20 28 50" />
						<path class="raisins" d="M66 62v.1M76 48v.1M92 54v.1M97 70v.1M80 72v.1" />
						<path d="M85 31a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM80 26q0-8 7-11" />
						{#if custard >= 70 && custard < 90}
							<path class="palm" d="M64 42q4-11 2-26M64 18q-9-5-14 4M64 18q-3-10-13-9M64 18q2-10 11-8M64 18q9-4 13 5" />
						{/if}
						<g clip-path="url(#bowl)"><rect class="custard" x="0" y="36" width="160" height="60" style:translate="0 {60 - custard * 0.6}px" /></g>
						<path d="M12 34h136M20 34c0 38 24 60 60 60s60-22 60-60M58 104h44M66 92l-3 12M94 92l3 12" />
					</svg>
				</div>
				<Slider bind:value={custard} label="How much custard?" name="custard" format={(n) => `${n}%`} />
				<p class="verdict">{verdict}</p>
				<div class="buttons">
					<button>Order it</button>
					<button type="reset">Start again</button>
					<span role="status">{ordered && `Sent: ${ordered}`}</span>
				</div>
			</form>

			<section>
				<Slider
					bind:value={gravity}
					label="Gravity"
					min={0}
					max={3}
					step={0.1}
					format={(n) => (n === 0 ? 'off' : `${n.toFixed(1)} g`)}
				/>
				<div style:--slider-colour="hsl({hue} 70% 50%)">
					<Slider bind:value={hue} label="Its own colour" max={360} format={(n) => `${n}°`} />
				</div>
				<Slider value={11} max={11} label="Volume (the neighbours have been round)" disabled />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>—</td><td>What they’re choosing. Everybody sees it.</td></tr>
				<tr><td><code>value</code></td><td><code>number</code></td><td>the lowest</td><td>The number. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>min</code></td><td><code>number</code></td><td><code>0</code></td><td>The lowest number.</td></tr>
				<tr><td><code>max</code></td><td><code>number</code></td><td><code>100</code></td><td>The highest number.</td></tr>
				<tr><td><code>step</code></td><td><code>number</code></td><td><code>1</code></td><td>How far each press of an arrow key goes.</td></tr>
				<tr>
					<td><code>format</code></td><td><code>(n) =&gt; string</code></td><td>just the number</td>
					<td>How to write the number. Screen readers say it, too.</td>
				</tr>
				<tr>
					<td>anything else</td><td></td><td></td>
					<td>Goes to the input, such as <code>name</code>, <code>disabled</code> or <code>onchange</code>.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
		max-width: 30rem;
		margin-inline: auto;
	}
	section {
		display: grid;
		gap: 0.75rem;
	}
	.pudding {
		--slider-colour: light-dark(#a87b2d, #d9b45b);
	}
	/* A pale tablecloth, in both themes. */
	.table {
		display: grid;
		place-items: center;
		margin-bottom: 1.5rem;
		padding: 1.5rem;
		border-radius: 0.75rem;
		background: #fbf7ee;
	}
	svg {
		width: min(20rem, 100%);
		fill: none;
		stroke: #10151f;
		stroke-width: 1.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.raisins {
		stroke-width: 4;
	}
	.palm {
		stroke: #8a6a1c;
	}
	/* You can still see the pudding in there, until you can't. */
	.custard {
		fill: #d9b45b;
		fill-opacity: 0.88;
		stroke: #a87b2d;
	}
	.verdict {
		min-height: 1.5em;
		margin: 0 0 1rem;
		font: 1.375rem / 1.3 Georgia, serif;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	button {
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
</style>
