<script lang="ts">
	import { asset } from '$app/paths';
	import PauseButton from '../PauseButton.svelte';
	import ElectricBorder from '$lib/components/ElectricBorder.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/electricborder')!;

	const codeExplanation =
		'ElectricBorder distorts a stroked rectangle with SVG <feTurbulence> + <feDisplacementMap>, with <animate> driving the turbulence baseFrequency for a live crackling perimeter. Three intensities (mild / crackling / lightning) tune turbulence frequency, distortion scale, animation speed, stroke width, and glow blur together. A module-scoped counter assigns a unique <filter id> per instance so multiple borders on the same page never collide. Reduced motion freezes the animation.';

	let paused = $state(false);

	const palettes = [
		{ value: 'gold', label: 'Gold' },
		{ value: 'electric-blue', label: 'Blue' },
		{ value: 'plasma-purple', label: 'Purple' },
		{ value: 'volt-yellow', label: 'Yellow' }
	] as const;
	let palette = $state<(typeof palettes)[number]['value']>('gold');

	/** How much of a spark each one gives you. Each drawing is 48 wide and 48 high. */
	const shocks = [
		{ intensity: 'mild', title: 'A woolly jumper', words: 'You’ll feel it on the door handle.', lines: 'M17 8 6 15l4 12 5-2v16h18V25l5 2 4-12-11-7q-7 7-14 0M15 34h18M15 38h18' },
		{ intensity: 'crackling', title: 'A balloon, rubbed on the cat', words: 'The cat will feel it later. So will you.', lines: 'M24 4c9 0 14 7 14 14 0 8-7 16-14 16S10 26 10 18C10 11 15 4 24 4ZM24 34l-3 4h6zM24 38q-5 3 0 5t0 4M17 16q1-5 5-6' },
		{ intensity: 'lightning', title: 'A kite, in a storm', words: 'Please go home.', lines: 'M30 3 44 17 24 31 16 17ZM30 3l-6 28M16 17h28M24 31q-9 1-9 7t-9 7M17 33l-4-2M16 36l3 4' }
	] as const;

	const excuses = ['I said don’t.', 'That was the whole street.', 'The fridge says goodbye.', 'It does that now.'];
	let presses = $state(0);
</script>

<svelte:head>
	<title>ElectricBorder — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Animated electric-arc border for any element. SVG filter + animate, three intensities, four palettes."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'SVG filter', 'Wrapper', 'Reduced-motion safe']}
	{codeExplanation}
>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="eb-stack">
			<section>
				<h3>Your cousin mended the lamp</h3>
				<div class="eb-room">
					<ElectricBorder {paused} intensity="lightning" palette="gold" radius={4}>
						<img src={asset('/img/photos/lamp.webp')} alt="A green desk lamp, bent low" />
					</ElectricBorder>
					<div class="eb-note">
						<p>“It only needed one more wire. Ignore the noise.”</p>
						<ElectricBorder {paused} intensity="crackling" palette="gold" radius={4}>
							<button type="button" onclick={() => presses++}>Don’t press this</button>
						</ElectricBorder>
						<p role="status">{presses ? excuses[(presses - 1) % excuses.length] : ''}</p>
					</div>
				</div>
			</section>

			<section>
				<h3>How much of a shock?</h3>
				<fieldset>
					<legend>Colour</legend>
					{#each palettes as { value, label } (value)}
						<label><input type="radio" {value} bind:group={palette} /> {label}</label>
					{/each}
				</fieldset>
				<div class="eb-shocks">
					{#each shocks as { intensity, title, words, lines } (intensity)}
						<ElectricBorder {paused} {intensity} {palette} radius={4}>
							<div class="eb-card">
								<svg viewBox="0 0 48 48" aria-hidden="true"><path d={lines} /></svg>
								<h4>{title}</h4>
								<p>{words}</p>
								<code>{intensity}</code>
							</div>
						</ElectricBorder>
					{/each}
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>intensity</code></td>
					<td><code>'mild' | 'crackling' | 'lightning'</code></td>
					<td><code>'crackling'</code></td>
					<td>Bundles turbulence, distortion, animation, stroke and halo together.</td>
				</tr>
				<tr>
					<td><code>palette</code></td>
					<td><code>'gold' | 'electric-blue' | 'plasma-purple' | 'volt-yellow'</code></td>
					<td><code>'electric-blue'</code></td>
					<td>Stroke + glow halo preset.</td>
				</tr>
				<tr>
					<td><code>radius</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>Border radius in pixels for the stroked rectangle.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>The element to wrap with the electric border.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Holds the crackle still.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.eb-stack {
		display: grid;
		gap: 2.5rem;
	}

	h3 {
		margin: 0 0 0.75rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	/* Sparks need the dark, whichever theme the page is in. */
	.eb-room,
	.eb-shocks {
		border-radius: 0.75rem;
		background: #10151f;
		color: #f4f1ea;
	}

	.eb-room {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 2rem 3rem;
		padding: 3rem 1.5rem;
	}

	.eb-room img {
		display: block;
		width: min(15rem, 60vw);
		aspect-ratio: 4 / 5;
		border-radius: 4px;
		object-fit: cover;
	}

	.eb-note {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
		max-width: 16rem;
	}

	.eb-note p {
		margin: 0;
		color: inherit;
		font: 1.25rem / 1.35 Georgia, serif;
	}

	.eb-note [role='status'] {
		min-height: 1.35em;
		color: #d9b45b;
	}

	.eb-note button {
		display: block;
		min-height: 2.75rem;
		padding: 0.6rem 1.25rem;
		border: 0;
		border-radius: 4px;
		background: #1f2840;
		color: #f4f1ea;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.eb-note button:focus-visible {
		outline: 3px solid #f4f1ea;
		outline-offset: 6px;
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
		margin: 0 0 0.5rem;
		padding: 0;
		border: 0;
	}

	legend {
		float: left; /* So the words sit in the row with the choices. */
		padding: 0;
		font-weight: 600;
		line-height: 2.75rem;
	}

	label {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 2.75rem;
		cursor: pointer;
	}

	input {
		accent-color: #a87b2d;
	}

	.eb-shocks {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2rem;
		padding: 2rem;
	}
	/* All three in a row, or one under another. Never two and a spare. */
	@media (min-width: 40rem) {
		.eb-shocks {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.eb-card {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.5rem;
		box-sizing: border-box;
		min-height: 15rem;
		padding: 1.5rem 1rem;
		text-align: center;
	}

	.eb-card svg {
		width: 4.5rem;
		fill: none;
		stroke: #d9b45b;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.eb-card h4 {
		margin: 0;
		color: inherit;
		font: 400 1.25rem / 1.2 Georgia, serif;
		text-transform: none;
	}

	.eb-card p {
		margin: 0;
		color: #cfc6b2;
	}

	.eb-card code {
		margin-top: auto;
		background: none;
		color: #d9b45b;
	}
</style>
