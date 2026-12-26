<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import FollowTheLeader from '$lib/components/FollowTheLeader.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/followtheleader')!;

	const excuses = ['Thank you for understanding.', 'We did ask nicely.', 'Now they’ve told their friends.', 'You’re only making it worse.', 'They know your name now.', 'Please take them home with you.'];
	let peas = $state(0);
	const family = $derived([duck, ...Array.from({ length: 4 + peas }, () => duckling)]);

	// Everyone looks left, on a 48 by 48 square: the shape that's filled in, then the lines on it.
	const drawings = {
		duck: ['M12 14a6 6 0 1 1 11 4c-1 4 3 5 8 5 4 0 8-2 11-5 1 11-5 19-15 19-9 0-15-5-14-12 0-4 2-5 2-8l-9-1c1-2 4-3 6-2Z', 'M17 13v.1M23 31c4 3 9 3 12-1M22 40v6M30 40v6'],
		duckling: ['M13 20a8 8 0 1 1 14 3c7-1 12 0 15-4 2 13-6 23-18 23S9 33 14 27c-1-1-1-2-1-3l-7-1c1-2 4-3 7-3Z', 'M19 18v.1M24 33c3 2 7 2 9-1M20 42v4M28 42v4'],
		dog: ['M5 20c1-4 5-5 8-6 2-6 9-6 10 0l1 9h14c4 0 7 3 7 7v8H16V27c-4 0-10-3-11-7Z', 'M22 12c5 2 4 10 0 13M11 19v.1M18 38v8M24 38v8M37 38v8M43 38v8M44 27c3-2 3-7 2-10'],
		sheep: ['M19 17c3-6 11-6 13-1 6-3 12 2 10 7 5 3 4 11-2 12-2 6-10 7-13 3-5 4-13 1-12-4-4-1-6-4-5-7l6-1Z', 'M16 26c-6 2-12-1-12-7 0-5 6-8 11-6l4 4M10 18v.1M15 13c3-2 7 0 6 4M19 38v8M24 39v7M33 39v7M38 37v9'],
		engine: ['M6 22h20V10h16v28H6ZM11 22v-9h6v9', 'M30 15h8v8h-8ZM13 37a5 5 0 1 0 0 10 5 5 0 1 0 0-10M33 35a6 6 0 1 0 0 12 6 6 0 1 0 0-12M6 30H2M10 9c0-4 5-3 5-6'],
		carriage: ['M5 16h38v22H5Z', 'M10 21h8v8h-8ZM24 21h8v8h-8ZM13 38a4 4 0 1 0 0 8 4 4 0 1 0 0-8M35 38a4 4 0 1 0 0 8 4 4 0 1 0 0-8M5 34H1M43 34h4'],
		ant: ['M10 27a6 6 0 1 0 0 12 6 6 0 1 0 0-12M22 29a5 5 0 1 0 0 10 5 5 0 1 0 0-10M36 25a9 8 0 1 0 0 16 9 8 0 1 0 0-16', 'M9 27l-5-9M13 27l3-10M19 38l-5 8M23 39v7M26 38l5 8M8 32v.1'],
		cake: ['M6 24 34 14l9 8v22H6Z', 'M6 24h37M6 33c6 3 12-3 18 0s12-3 19 0M31 13a3 3 0 1 0 0-6 3 3 0 1 0 0 6']
	};

	const parades = [
		{ name: 'Sheep', sign: 'Shortcut to the other field', line: [dog, sheep, sheep, sheep, sheep, sheep], ground: '#e4e8d8' },
		{ name: 'Train', sign: 'The 8:15 is running late', line: [engine, carriage, carriage, carriage, carriage], ground: '#e9e4da' },
		{ name: 'Ants', sign: 'Whose picnic is this?', line: [ant, ant, ant, ant, ant, ant, cake], ground: '#f0e2d8' }
	];
	let chosen = $state(0);
	let late = $state(false);
	const parade = $derived(parades[chosen]);

	const codeExplanation =
		'The script only notes where your hand is. CSS does the moving: every follower heads for its own spot behind the leader, and each is a little slower than the one in front, which spreads them into a line. When you stop, they catch up and line up. Nothing runs while you’re still.';
</script>

<svelte:head>
	<title>FollowTheLeader — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#snippet drawing([shape, lines]: string[])}
	<svg class="ftl-drawing" viewBox="0 0 48 48"><path class="shape" d={shape} /><path d={lines} /></svg>
{/snippet}
{#snippet duck()}{@render drawing(drawings.duck)}{/snippet}
{#snippet duckling()}{@render drawing(drawings.duckling)}{/snippet}
{#snippet dog()}{@render drawing(drawings.dog)}{/snippet}
{#snippet sheep()}{@render drawing(drawings.sheep)}{/snippet}
{#snippet engine()}{@render drawing(drawings.engine)}{/snippet}
{#snippet carriage()}{@render drawing(drawings.carriage)}{/snippet}
{#snippet ant()}{@render drawing(drawings.ant)}{/snippet}
{#snippet cake()}{@render drawing(drawings.cake)}{/snippet}

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS transitions', 'Pointer', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="ftl">
			<FollowTheLeader followers={family} late>
				<section class="pond">
					<h3>Please don’t feed the ducks</h3>
					<p role="status">{excuses[peas]}</p>
					<button type="button" onclick={() => (peas = (peas + 1) % excuses.length)}>
						{peas === excuses.length - 1 ? 'Say sorry' : 'Drop a pea'}
					</button>
				</section>
			</FollowTheLeader>

			<div>
				<FollowTheLeader followers={parade.line} {late}>
					<section class="field" style:background={parade.ground}>
						<h3>{parade.sign}</h3>
					</section>
				</FollowTheLeader>
				<div class="controls">
					<fieldset>
						<legend>Who’s following?</legend>
						{#each parades as { name }, i (name)}
							<label><input type="radio" name="parade" value={i} bind:group={chosen} /> {name}</label>
						{/each}
					</fieldset>
					<label><input type="checkbox" bind:checked={late} /> The last one’s late</label>
				</div>
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>required</td><td>What they follow you round. Leave some room at the bottom, where they wait.</td></tr>
				<tr><td><code>followers</code></td><td><code>(string | Snippet)[]</code></td><td>required</td><td>Who follows, starting with the leader: snippets that draw them, or words. Draw them facing left.</td></tr>
				<tr><td><code>late</code></td><td><code>boolean</code></td><td><code>false</code></td><td>The last one doesn’t set off until you stop.</td></tr>
				<tr><td><code>--follower-size</code></td><td>CSS</td><td><code>2rem</code></td><td>How big they are. The leader is a bit bigger. Set it on whatever this is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.ftl {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	.pond,
	.field {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		align-content: start;
		gap: 1rem;
		min-height: 24rem;
		padding: 2.5rem 1rem 6rem; /* Room at the bottom, for waiting in. */
		border-radius: 0.75rem;
		color: #10151f;
		text-align: center;
	}

	.pond {
		/* Sky, then water. */
		background: linear-gradient(#fbf7ee 55%, #a87b2d 55% calc(55% + 2px), #dbe2ea 0);
	}

	.field {
		min-height: 18rem;
	}

	h3 {
		max-width: 100%;
		margin: 0;
		color: inherit;
		font: 400 clamp(1.75rem, 7vw, 3rem) / 1.15 Georgia, serif;
		text-transform: none;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.pond p {
		margin: 0;
		color: inherit;
		font-size: 1.125rem;
	}

	.pond button {
		min-height: 2.75rem;
		padding: 0.5rem 1.25rem;
		border: 2px solid #10151f;
		border-radius: 999px;
		background: #fbf7ee;
		color: #10151f;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.pond button:focus-visible {
		outline: 3px solid #10151f;
		outline-offset: 3px;
	}

	.controls,
	fieldset {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 1.25rem;
		color: var(--fg-1);
	}

	.controls {
		margin-top: 0.75rem;
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		float: left; /* So it sits beside the choices. */
		margin-right: 1.25rem;
	}

	label {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
	}

	/* Ink lines, filled with paper so they show up on anything. */
	.ftl-drawing {
		fill: none;
		stroke: #10151f;
		stroke-width: 1.4px;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Lines as fine on the big leader as on everyone behind. */
	.ftl-drawing path {
		vector-effect: non-scaling-stroke;
	}

	.ftl-drawing .shape {
		fill: #fbf7ee;
	}
</style>
