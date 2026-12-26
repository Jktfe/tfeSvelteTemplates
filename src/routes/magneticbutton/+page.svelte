<script lang="ts">
	import MagneticButton from '$lib/components/MagneticButton.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/magneticbutton')!;

	const volunteers = [
		{ words: 'Pick me!', pull: 0.7, look: 'gold', reply: "Wonderful. They've already broken a plate." },
		{ words: 'Not me', pull: -0.8, look: 'ink', reply: 'They did it. They are not speaking to you.' },
		{ words: 'If I must', pull: 0.12, look: 'plain', reply: 'One spoon. That was one spoon.' }
	];
	let reply = $state('');

	const codeExplanation =
		'Each time the pointer moves, the button works out how far away it is, and shifts part of the way towards it. The nearer the pointer, the stronger the pull. When you leave, a CSS transition springs it back, going slightly too far before it settles. The button is wrapped twice: the outer part stays where it lives, so there is always something still to measure from.';
</script>

<svelte:head>
	<title>MagneticButton — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Pointer', 'Button', 'Micro-interaction']} {codeExplanation}>
	{#snippet demo()}
		<section class="kitchen">
			<h3>Who wants to wash up?</h3>
			<svg viewBox="0 0 200 128" aria-hidden="true">
				<path class="gold" d="M36 40a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM52 24a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM172 52a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM182 34a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" />
				<path d="M20 124h160M46 112h104q-8 12-22 12H68q-14 0-22-12ZM54 100h104q-8 12-22 12H76q-14 0-22-12ZM44 88h104q-8 12-22 12H66q-14 0-22-12ZM58 76h96q-8 12-22 12H80q-14 0-22-12ZM52 64h96q-8 12-22 12H74q-14 0-22-12Z" />
				<path d="M78 34h36v20q0 10-10 10H88q-10 0-10-10ZM114 40q14-2 12 8t-13 7M88 34 77 12M79 5a4 7-25 1 1-7 3 4 7-25 0 1 7-3Z" />
			</svg>
			<div class="volunteers">
				{#each volunteers as { words, pull, look, reply: answer } (words)}
					<MagneticButton {pull}>
						<button type="button" class={look} onclick={() => (reply = answer)}>{words}</button>
					</MagneticButton>
				{/each}
			</div>
			<p role="status">{reply}</p>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>The button or link to move.</td>
				</tr>
				<tr>
					<td><code>pull</code></td>
					<td><code>number</code></td>
					<td><code>0.5</code></td>
					<td>How far it follows the pointer: 0.5 is half-way. Below 0, it backs away instead.</td>
				</tr>
				<tr>
					<td><code>reach</code></td>
					<td><code>number</code></td>
					<td><code>100</code></td>
					<td>How near the pointer has to be before it notices, in pixels.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.kitchen {
		padding: clamp(1.5rem, 6vw, 3rem) 1rem;
		border-radius: 1rem;
		background: #fbf7ee;
		color: #10151f;
		text-align: center;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
		text-wrap: balance;
	}

	.volunteers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 1.5rem 2.25rem;
		padding-block: 3.5rem 4rem;
	}

	svg {
		display: block;
		width: 100%;
		max-width: 15rem;
		margin: 1.5rem auto 0;
		overflow: visible;
		fill: none;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke: #10151f;
	}
	svg .gold {
		stroke: #a87b2d;
	}

	button {
		padding: 1rem 1.75rem;
		border: 1px solid #10151f;
		border-radius: 999px;
		background: #fff;
		color: #10151f;
		font: inherit;
		font-size: 1.25rem;
		font-weight: 600;
		cursor: pointer;
	}
	button.gold {
		background: #d9b45b;
	}
	button.ink {
		background: #10151f;
		color: #f4f1ea;
	}
	button:focus-visible {
		outline: 3px solid #8a6a1c;
		outline-offset: 4px;
	}

	p {
		min-height: 3em;
		margin: 0;
		font: italic 1.25rem / 1.4 Georgia, serif;
	}
</style>
