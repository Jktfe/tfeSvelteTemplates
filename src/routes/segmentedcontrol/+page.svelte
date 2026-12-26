<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';

	const shell = catalogShellPropsForSlug('/segmentedcontrol')!;

	const scones = [
		{ value: 'jam', label: 'Jam first' },
		{ value: 'cream', label: 'Cream first' },
		{ value: 'both', label: 'Both at once' }
	];
	const verdicts: Record<string, string> = {
		jam: 'Cornwall nods. Devon has put down its cup.',
		cream: 'Devon is delighted. Cornwall is writing a letter.',
		both: 'Neither will speak to you.'
	};
	let scone = $state('jam');
	let ordered = $state('');
	function order(event: SubmitEvent) {
		event.preventDefault();
		ordered = `scone=${new FormData(event.currentTarget as HTMLFormElement).get('scone')}`;
	}

	const sides = [
		{ value: 'start', label: 'Start', lines: 'M3 6h18M3 12h10M3 18h14' },
		{ value: 'center', label: 'Middle', lines: 'M3 6h18M7 12h10M5 18h14' },
		{ value: 'end', label: 'End', lines: 'M3 6h18M11 12h10M7 18h14' }
	];
	let side = $state('start');

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium' },
		{ value: 'l', label: 'Enormous', disabled: true }
	];
	let size = $state('m');

	const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => ({
		value: day,
		label: day
	}));
	let bins = $state('');

	const codeExplanation =
		'These are ordinary radio buttons with their own circles hidden, so the browser does the arrow keys, forms and screen readers. The one that’s picked gets an anchor name, and one highlight sits wherever that name is. When the name moves, a CSS transition slides the highlight across. No JavaScript measures anything.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Radio', 'Keyboard', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<form class="tea" onsubmit={order} onreset={() => (ordered = '')}>
				<h3>How do you do your scone?</h3>
				<svg class="plate" data-first={scone} viewBox="0 0 200 116" aria-hidden="true">
					<path d="M52 98V78c0-9 5-14 14-14h68c9 0 14 5 14 14v20zM54 82q22 7 46 1t46 1" />
					<path class="jam" d="M56 64c-5-9 4-14 14-12 9-5 20-3 30-2 11-3 22-2 30 2 11-1 18 4 14 12z" />
					<path class="cream" d="M56 64c-6-8 1-15 11-14 4-7 15-8 21-3 8-6 19-5 24 1 9-3 17-1 20 5 9 0 15 5 12 11z" />
					<path d="M12 98h176M28 98q4 10 18 10h108q14 0 18-10" />
				</svg>
				<SegmentedControl label="How do you do your scone?" name="scone" options={scones} bind:value={scone} />
				<p class="verdict" role="status">{verdicts[scone]}</p>
				<div class="buttons">
					<button>Order it</button>
					<button type="reset">Start again</button>
					<span role="status">{ordered && `Sent: ${ordered}`}</span>
				</div>
			</form>

			<section>
				<h3>Pictures instead of words</h3>
				<SegmentedControl label="Where the words go" options={sides} bind:value={side}>
					{#snippet choice(option)}
						<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
							<path d={sides.find((s) => s.value === option.value)?.lines} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
						</svg>
					{/snippet}
				</SegmentedControl>
				<p style:text-align={side}>A screen reader still says “Start”, “Middle” and “End”.</p>
			</section>

			<section class="ice">
				<h3>One’s sold out, and it has its own colour</h3>
				<SegmentedControl label="Size of ice cream" options={sizes} bind:value={size} />
			</section>

			<section>
				<h3>Lots of choices, and nothing picked yet</h3>
				<SegmentedControl label="Bin day" options={days} bind:value={bins} />
				<p role="status">{bins ? `Bin day is ${bins}. It was yesterday.` : 'When is bin day?'}</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>—</td><td>What they’re choosing. Screen readers say this.</td></tr>
				<tr>
					<td><code>options</code></td><td><code>SegmentedOption[]</code></td><td>—</td>
					<td>Each has a <code>value</code> and a <code>label</code>. Add <code>disabled</code> to one that can’t be picked.</td>
				</tr>
				<tr><td><code>value</code></td><td><code>string</code></td><td><code>''</code></td><td>The one that’s picked. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>What to call the answer in a form.</td></tr>
				<tr>
					<td><code>choice</code></td><td><code>Snippet</code></td><td>its label</td>
					<td>Draws each choice your own way, such as a picture. It’s given the option.</td>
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
		max-width: 32rem;
		margin-inline: auto;
	}
	.demo h3 { margin: 0 0 0.75rem; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	.demo p { margin: 0.75rem 0 0; }
	.tea { display: grid; justify-items: center; text-align: center; }

	/* A pale tablecloth. Jam and cream swap places on top of the scone. */
	.plate {
		box-sizing: border-box;
		width: 100%;
		height: 13rem;
		margin-bottom: 1.5rem;
		padding: 1.5rem;
		border-radius: 0.75rem;
		background: #fbf7ee;
		fill: none;
		stroke-width: 1.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #10151f;
	}
	.plate path { vector-effect: non-scaling-stroke; }
	.jam, .cream { transform-box: fill-box; transform-origin: bottom; transition: transform 0.35s; }
	.jam { fill: #7d2e22; }
	.cream { fill: #fff; transform: translateY(-12px); }
	.plate[data-first="cream"] .jam { transform: translateY(-14px); }
	.plate[data-first="cream"] .cream { transform: none; }
	/* Half each, side by side. */
	.plate[data-first="both"] .jam { transform: translateX(-22px) scaleX(0.52); }
	.plate[data-first="both"] .cream { transform: translateX(22px) scaleX(0.52); }

	.verdict { min-height: 1.5em; font: 1.375rem / 1.3 Georgia, serif; }
	.buttons { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.5rem; margin-top: 1rem; }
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
	.tea { --segmented-colour: light-dark(#10151f, #d9b45b); --segmented-ink: light-dark(#f4f1ea, #10151f); }
	.ice { --segmented-colour: #7d2e22; --segmented-ink: #fff; }
	@media (prefers-reduced-motion: reduce) {
		.jam, .cream { transition: none; }
	}
</style>
