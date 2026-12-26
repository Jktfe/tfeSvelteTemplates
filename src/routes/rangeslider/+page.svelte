<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import RangeSlider from '$lib/components/RangeSlider.svelte';

	const shell = catalogShellPropsForSlug('/rangeslider')!;

	const bowls = [
		{ whose: 'Father Bear', degrees: 85, size: 6 },
		{ whose: 'Mother Bear', degrees: 15, size: 5 },
		{ whose: 'Baby Bear', degrees: 50, size: 4 }
	];
	let coolest = $state(40);
	let hottest = $state(60);
	const verdict = (degrees: number) => (degrees < coolest ? 'Too cold' : degrees > hottest ? 'Too hot' : 'Just right');
	const eaten = $derived(bowls.filter((bowl) => verdict(bowl.degrees) === 'Just right').length);
	const ending = $derived(
		[
			'Goldilocks goes home hungry. The bears never know.',
			'One bowl gone. Now, about those chairs…',
			'Two bowls. She may need the bigger bed.',
			'All three! The bears would like a word.'
		][eaten]
	);

	let from = $state(40);
	let to = $state(120);
	let sent = $state('');
	function book(event: SubmitEvent) {
		event.preventDefault();
		sent = new FormData(event.currentTarget as HTMLFormElement).getAll('gold').join(' and ');
	}

	const codeExplanation =
		'These are two ordinary range inputs, one on top of the other. Each is cut off halfway between the two handles, so a press always goes to the nearest one, and the browser does the rest. When both handles are in the same place, it waits to see which way you pull, and moves that one.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Keyboard', 'Touch', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="porridge">
				<ul role="list">
					{#each bowls as { whose, degrees, size } (whose)}
						<li class={{ right: verdict(degrees) === 'Just right' }}>
							<svg viewBox="0 0 96 92" style:--size="{size}rem" aria-hidden="true">
								<path class="steam" style:opacity={(degrees - 30) / 50} d="M36 36q-6-7 0-14t0-14M48 34q-6-7 0-14t0-14M60 36q-6-7 0-14t0-14" />
								<path class="oats" d="M12 54q7-10 17-7 8-6 19-3 11-4 19 3 10-2 17 7z" />
								<path class="spoon" d="M58 72 82 28q-5-7 1-13 7 1 5 10l-6 3" />
								<path class="bowl" d="M8 54h80c0 21-15 32-40 32S8 75 8 54ZM30 86h36" />
							</svg>
							<strong>{verdict(degrees)}</strong>
							<span>{whose}, {degrees}°</span>
						</li>
					{/each}
				</ul>
				<RangeSlider
					bind:low={coolest}
					bind:high={hottest}
					label="Goldilocks likes it"
					lowLabel="coolest"
					highLabel="hottest"
					format={(n) => `${n}°`}
				/>
				<p class="ending">{ending}</p>
			</section>

			<form onsubmit={book} onreset={() => (sent = '')}>
				<RangeSlider
					bind:low={from}
					bind:high={to}
					label="A cave for the weekend"
					min={0}
					max={200}
					step={10}
					name="gold"
					format={(n) => `${n} gold`}
				/>
				<div class="buttons">
					<button>Find me a cave</button>
					<button type="reset">Start again</button>
					<span role="status">{sent && `Looking between ${sent}`}</span>
				</div>
			</form>

			<RangeSlider low={9} high={17} max={24} label="When the bears are out (ask them)" format={(n) => `${n}:00`} disabled />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>—</td><td>What they’re choosing. Everybody sees it.</td></tr>
				<tr><td><code>low</code></td><td><code>number</code></td><td><code>min</code></td><td>The lower number. Use <code>bind:low</code>.</td></tr>
				<tr><td><code>high</code></td><td><code>number</code></td><td><code>max</code></td><td>The higher number. Use <code>bind:high</code>.</td></tr>
				<tr><td><code>min</code></td><td><code>number</code></td><td><code>0</code></td><td>The lowest they can choose.</td></tr>
				<tr><td><code>max</code></td><td><code>number</code></td><td><code>100</code></td><td>The highest they can choose.</td></tr>
				<tr><td><code>step</code></td><td><code>number</code></td><td><code>1</code></td><td>How far each press of an arrow key goes.</td></tr>
				<tr>
					<td><code>format</code></td><td><code>(n) =&gt; string</code></td><td>just the number</td>
					<td>How to write each number. Screen readers say it, too.</td>
				</tr>
				<tr>
					<td><code>lowLabel</code>, <code>highLabel</code></td><td><code>string</code></td><td><code>'lowest'</code>, <code>'highest'</code></td>
					<td>What screen readers call each handle, after the label.</td>
				</tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>In a form, both are sent under this name, the lower one first.</td></tr>
				<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Nobody can move it, and it isn’t sent.</td></tr>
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
	/* A dark table, before anybody's up. */
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
		gap: 0.5rem;
		margin: 0 0 1.5rem;
		padding: 2rem 0.75rem 1.5rem;
		border-radius: 0.75rem;
		background: #10151f;
		color: #f4f1ea;
		list-style: none;
		text-align: center;
	}
	li {
		display: grid;
		justify-items: center;
		margin: 0;
	}
	li strong {
		color: #d9b45b;
		font: 400 clamp(1rem, 5vw, 1.25rem) / 1.4 Georgia, serif;
		white-space: nowrap; /* So the three bowls stay level. */
	}
	li span {
		font-size: 0.875rem;
	}
	svg {
		width: 100%;
		max-width: calc(var(--size) * 1.3);
		margin-bottom: 0.5rem;
		fill: none;
		stroke-width: 1.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #f4f1ea;
	}
	.bowl {
		fill: #10151f;
	}
	.steam {
		stroke: #d9b45b;
	}
	.oats {
		fill: #5b4330;
		stroke: #d9b45b;
	}
	/* She ate it. There's only the spoon left. */
	.spoon,
	.right .oats,
	.right .steam {
		visibility: hidden;
	}
	.right .spoon {
		visibility: visible;
	}
	.porridge,
	form {
		--range-colour: light-dark(#a87b2d, #d9b45b);
	}
	.ending {
		min-height: 3em;
		margin: 0;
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
