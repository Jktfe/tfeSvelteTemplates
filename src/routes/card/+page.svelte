<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import Card from '$lib/components/Card.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/card')!;

	let numbersLeft = $state(5);
	let measured = $state(false);
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Layout', 'A11y', 'No script', 'Zero deps']}
	codeExplanation="The link in each heading has an invisible box that CSS stretches over the whole card. So you can press anywhere, but a screen reader only hears the heading. The buttons sit above that box, so they still work by themselves."
>
	{#snippet demo()}
		<div class="cd-demo">
			<h3>In the village shop window</h3>
			<div class="cd-window">
				<Card>
					{#snippet picture()}{@render tortoise('Lost')}{/snippet}
					<h4><a href="#cd-lost">Lost: one tortoise</a></h4>
					<p>Last seen on Tuesday, going fast. Answers to “Dash”.</p>
					{#snippet buttons()}
						<button type="button" onclick={() => numbersLeft--} disabled={!numbersLeft}>
							{numbersLeft ? `Tear off our number (${numbersLeft} left)` : 'All gone. Shout, please'}
						</button>
					{/snippet}
				</Card>

				<Card>
					{#snippet picture()}
						<svg class="cd-drawing" viewBox="0 0 150 100" role="img" aria-label="A grand piano, halfway out of an upstairs window">
							<!-- The wall, the window, then the piano leaning out of it. -->
							<path d="M0 20h24M126 20h24M0 40h20M122 40h28M0 80h150M8 60h18M128 60h16" />
							<path d="M32 14h62v56H32zM63 14v18M28 70h70v5H28z" />
							<g transform="rotate(12 80 50)">
								<path class="cd-piano" d="M52 34h44q22 0 24 16v8H52z" />
								<path class="cd-keys" d="M52 50h40v7H52z" />
								<path d="M58 50v4M64 50v4M70 50v4M76 50v4M82 50v4M88 50v4M60 58v15M112 58v15" />
							</g>
						</svg>
					{/snippet}
					<h4><a href="#cd-piano">Piano, free</a></h4>
					<p>You carry. It’s only on the fourth floor. We’d started, but Colin has gone home, so please hurry.</p>
					{#snippet buttons()}
						<button type="button" onclick={() => (measured = !measured)}>{measured ? 'It won’t fit' : 'Measure my front door'}</button>
					{/snippet}
				</Card>

				<Card>
					{#snippet picture()}{@render tortoise('Found')}{/snippet}
					<h4><a href="#cd-found">Found: one tortoise</a></h4>
					<p>Not slow.</p>
				</Card>

				<Card>
					<h4>No more adverts for parrots</h4>
					<p>The last one kept answering the shop’s phone. It has ordered six hundred crumpets.</p>
					<p>— The management</p>
				</Card>
			</div>

			<div class="cd-notes">
				<p>Press a card to read the back of it. The management’s has nothing on the back.</p>
				<p id="cd-lost"><strong>Lost: one tortoise.</strong> He was only out of my sight for a second. By then he was a dot.</p>
				<p id="cd-piano"><strong>Piano, free.</strong> The lift works. The lift is also smaller than the piano.</p>
				<p id="cd-found"><strong>Found: one tortoise.</strong> It came in, ate a lettuce, and left by the back door. Twice.</p>
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Your heading and words. A link in the heading makes the whole card one you can press.</td></tr>
				<tr><td><code>picture</code></td><td><code>Snippet</code></td><td>none</td><td>An <code>img</code> or an <code>svg</code>, for the top of the card.</td></tr>
				<tr><td><code>buttons</code></td><td><code>Snippet</code></td><td>none</td><td>Buttons for the bottom. In a row of cards, they line up.</td></tr>
				<tr><td><code>--card-paper</code></td><td>CSS colour</td><td>a faint tint</td><td>The card’s background. Set it on the card’s parent.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

{#snippet tortoise(which: 'Lost' | 'Found')}
	<img
		src={asset('/img/photos/tortoise.webp')}
		alt={which === 'Lost' ? 'A tortoise, not stopping to be photographed' : 'The very same tortoise, not sorry at all'}
		width="900"
		height="600"
	/>
{/snippet}

<style>
	.cd-demo {
		display: grid;
		gap: 1rem;
	}

	.cd-window {
		--card-paper: #fbf7ee;
		display: grid;
		/* Two across, or one on a phone. The 40% leaves no room for a third. */
		grid-template-columns: repeat(auto-fit, minmax(min(100%, max(10.5rem, 40%)), 1fr));
		gap: 1.25rem;
		padding: 1.25rem;
		border: 0.6rem solid #10151f;
		border-block-end-color: #a87b2d;
		background: #dbe2ea;
		color: #10151f;
	}

	.cd-window h4 {
		font: 400 1.4rem/1.2 Georgia, serif;
		text-transform: none;
	}

	.cd-drawing {
		background: #ece5d6;
		fill: none;
		stroke: #10151f;
		stroke-width: 1;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.cd-piano {
		fill: #10151f;
	}

	.cd-keys {
		fill: #fbf7ee;
	}

	.cd-window button {
		min-height: 44px;
		padding: 0.5rem 0.9rem;
		border: 2px dashed currentColor;
		border-radius: 0.4rem;
		cursor: pointer;
	}

	.cd-window button:disabled {
		cursor: default;
		opacity: 0.75;
	}

	.cd-window button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: 2px;
	}

	/* The back of the card you pressed. The browser knows which, from the # in the address. */
	.cd-notes {
		min-height: 3.5rem;
	}

	.cd-notes p[id] {
		display: none;
		scroll-margin-top: 50vh;
	}

	.cd-notes p:target {
		display: block;
		margin-top: 0.5rem;
	}
</style>
