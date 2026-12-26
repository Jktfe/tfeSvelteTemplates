<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import XrayText from '$lib/components/XrayText.svelte';

	const shell = catalogShellPropsForSlug('/xraytext')!;

	const bags = [
		{ says: 'Just socks', has: '28 cheeses', color: '#b91c1c' },
		{ says: 'My grandmother', has: '3 otters, 1 coat', color: '#1d4ed8' },
		{ says: 'Travel pillow', has: 'A live goose', color: '#15803d' }
	];

	const claims = [
		{ says: 'Fluent in Spanish', means: 'Can order a beer' },
		{ says: 'Excellent references', means: "It's my mum" },
		{ says: 'Great attention to detail', means: 'Graet attention to detial' }
	];

	const codeExplanation =
		'The secret sits right on top of the words, cut to a small circle with clip-path. A CSS animation moves the circle from side to side. When you point at it, a few lines of script tell the circle where you are. When you press, the circle grows until it shows everything.';
</script>

<svelte:head>
	<title>XrayText — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'clip-path', 'Text', 'Pointer']} {codeExplanation}>
	{#snippet demo()}
		<div class="xtd">
			<section>
				<h3>Nothing to declare</h3>
				<p>Point at a case to move the X-ray. Press it to look inside.</p>
				<div class="belt">
					{#each bags as bag (bag.says)}
						<div class="bag" style:background={bag.color}>
							<XrayText text={bag.says} revealText={bag.has} />
						</div>
					{/each}
				</div>
			</section>

			<section>
				<h3>An honest CV</h3>
				<ul>
					{#each claims as claim (claim.says)}
						<li><XrayText text={claim.says} revealText={claim.means} /></li>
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
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>What everyone can see.</td></tr>
				<tr><td><code>revealText</code></td><td><code>string</code></td><td>required</td><td>What the X-ray finds.</td></tr>
				<tr><td><code>--lens</code></td><td>CSS</td><td><code>1.1em</code></td><td>How far the X-ray reaches from its middle. Set it on whatever the words are inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.xtd {
		color: var(--fg-1);
	}

	.xtd,
	.belt {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	p {
		margin: 0.25rem 0 0;
		color: var(--fg-2);
	}

	.belt {
		margin-top: 2.5rem;
		justify-items: center;
	}

	/* A suitcase, with a handle on top. */
	.bag {
		position: relative;
		display: grid;
		width: min(100%, 26rem);
		border-radius: 1rem;
		color: white;
		font-size: clamp(1.75rem, 9vw, 2.75rem);
		font-weight: 800;
		line-height: 1.1;
		box-shadow: 0 0.5rem 1.25rem rgb(0 0 0 / 0.25);
	}

	.bag::before {
		content: '';
		position: absolute;
		bottom: 100%;
		left: calc(50% - 2.5rem);
		width: 5rem;
		height: 1.1rem;
		border: 0.4rem solid #78716c;
		border-bottom: 0;
		border-radius: 0.6rem 0.6rem 0 0;
	}

	.bag > :global(button) {
		min-height: 7.5rem;
		border-radius: inherit;
	}

	ul {
		display: grid;
		justify-items: center;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
		font-size: clamp(1.25rem, 6vw, 1.75rem);
	}
</style>
