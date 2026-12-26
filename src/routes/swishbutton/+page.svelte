<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SwishButton from '$lib/components/SwishButton.svelte';

	const shell = catalogShellPropsForSlug('/swishbutton')!;

	const lines = [
		'Do not press this',
		'I did say',
		'You pressed it again',
		'It has feelings, you know',
		'Fine, have a biscuit',
		'That was the last biscuit'
	];
	let presses = $state(0);

	const codeExplanation =
		"The button has a second layer, in full colour, with its own copy of the words. CSS cuts that layer down to a small circle, and that's the dot you see. Pointing at the button lets the circle grow until it reaches every corner. There's no script in it at all.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Button', 'CSS only', 'Hover']} {codeExplanation}>
	{#snippet demo()}
		<div class="swd">
			<section class="swd-big">
				<SwishButton text={lines[presses % lines.length]} onclick={() => presses++} />
			</section>

			<section>
				<h3>In your own colours</h3>
				<div class="swd-row">
					<SwishButton text="Feed the cat" style="--swish-accent: #c2410c; --swish-on-accent: white" />
					<SwishButton text="Water the plants" style="--swish-accent: #15803d; --swish-on-accent: white" />
					<SwishButton text="Blame the dog" style="--swish-accent: #7c3aed; --swish-on-accent: white" />
				</div>
			</section>

			<section>
				<h3>A link, and a button that's switched off</h3>
				<div class="swd-row">
					<SwishButton text="Turn a card over" href="/flipcard" />
					<SwishButton text="Biscuits (sold out)" disabled />
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The words on the button.</td></tr>
				<tr><td><code>href</code></td><td><code>string</code></td><td>—</td><td>Where it goes. This makes it a link.</td></tr>
				<tr>
					<td>anything else</td>
					<td>—</td>
					<td>—</td>
					<td>Goes on to the button: <code>onclick</code>, <code>type="submit"</code>, <code>disabled</code>, <code>style</code> and so on.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.swd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	.swd-big {
		display: grid;
		place-items: center;
		padding-block: 3rem;
		font-size: clamp(1.25rem, 5vw, 2rem);
	}

	.swd-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}

	h3 {
		margin: 0 0 1rem;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
</style>
