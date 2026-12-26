<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ShinyText from '$lib/components/ShinyText.svelte';

	const shell = catalogShellPropsForSlug('/shinytext')!;

	const awards = [
		{ place: '1st', prize: 'Longest nap', metal: 'gold' },
		{ place: '2nd', prize: 'Loudest sneeze', metal: 'silver' },
		{ place: '3rd', prize: 'Also turned up', metal: 'bronze' }
	];

	const codeExplanation =
		"The words are there twice. The copy on top is see-through, apart from one slanted streak of colour, and a CSS animation slides that streak along. background-clip cuts it to the shape of the letters, so it only shows where there's ink. There's no script in it at all.";

	let paused = $state(false);
</script>

<svelte:head>
	<title>ShinyText — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS only', 'Text', 'Animation']} {codeExplanation}>
	{#snippet demo()}
		<PauseButton bind:paused />
		<div class="shd">
			<p class="shd-big"><ShinyText {paused} text="Freshly polished" /></p>

			<section>
				<h3>Household awards</h3>
				<ul>
					{#each awards as award (award.place)}
						<li class={award.metal}>
							<span>{award.place}</span>
							<strong><ShinyText {paused} text={award.prize} /></strong>
						</li>
					{/each}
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
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The words.</td></tr>
				<tr><td><code>seconds</code></td><td><code>number</code></td><td><code>3</code></td><td>How long it is from one streak to the next.</td></tr>
				<tr><td><code>paused</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Holds the streak where it is.</td></tr>
				<tr><td><code>--shine</code></td><td>CSS</td><td>orange, pink, blue</td><td>The streak's colours, with commas between them. Set it on whatever the words are inside.</td></tr>
				<tr><td><code>--star</code></td><td>CSS</td><td><code>#f59e0b</code></td><td>The star's colour.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.shd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		color: var(--fg-1);
	}

	.shd-big {
		margin: 2rem 0 0;
		font-size: clamp(2.25rem, 10vw, 5rem);
		font-weight: 800;
		line-height: 1.1;
		text-align: center;
	}

	h3 {
		margin: 0 0 1rem;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Wooden plaques, with metal letters. */
	li {
		--star: white;
		display: flex;
		align-items: baseline;
		gap: 1rem;
		padding: 1.25rem 1.5rem;
		border: 0.375rem solid #5b3a21;
		border-radius: 0.5rem;
		background: #2a1a10;
		font-size: clamp(1.375rem, 6vw, 2rem);
	}

	li > span {
		font-size: 1rem;
	}

	.gold {
		--shine: #fbbf24, white, #fbbf24;
		color: #eab308;
	}
	.silver {
		--shine: #94a3b8, white, #94a3b8;
		color: #a8b3c2;
	}
	.bronze {
		--shine: #d97742, #ffe4cf, #d97742;
		color: #d08350;
	}
</style>
