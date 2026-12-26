<script lang="ts">
	import CardStack from '$lib/components/CardStack.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import DatabaseStatus from '$lib/components/DatabaseStatus.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const shell = catalogShellPropsForSlug('/cardstack')!;
	const trio = $derived(data.cards.slice(0, 3));
	const codeExplanation =
		'Each print gets a slot in the fan. Selecting a print gives it the front slot and reveals its caption. CSS fits the pile to its container and removes the transitions when reduced motion is on.';
</script>

<svelte:head>
	<title>CardStack — TFE / Svelte Templates</title>
	<meta name="description" content="A fan of photo prints with hover, touch and keyboard controls." />
</svelte:head>

<div class="cardstack-showcase">
	<ComponentPageShell
		{...shell.props}
		{codeExplanation}
		tags={['Svelte 5', 'Touch', 'Keyboard']}
	>
		{#snippet demo()}
			<section class="prints">
				<CardStack cards={data.cards} />
				<!-- The caption sits under the prints so the first screen shows a complete title. -->
				<p class="edition">Field notes <span aria-hidden="true">/</span> 01</p>
				<h3>Postcards from outside</h3>
			</section>

			<div class="variants">
				<section>
					<h3>Stack to the left</h3>
					<p>Mirror the fan with <code>stackDirection="rtl"</code>.</p>
					<CardStack cards={trio} cardWidth={195} cardHeight={230} stackDirection="rtl" />
				</section>
				<section>
					<h3>One print, landscape</h3>
					<p>A single item still opens to show its caption.</p>
					<CardStack cards={trio.slice(0, 1)} cardWidth={260} cardHeight={170} />
				</section>
			</div>

			<DatabaseStatus usingDatabase={data.usingDatabase} source={data.dataSource} message={data.dataSourceMessage} />
		{/snippet}

		{#snippet api()}
			<table>
				<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
				<tbody>
					<tr><td><code>cards</code></td><td><code>PrintCard[]</code></td><td><code>[]</code></td><td>Objects with optional <code>image</code> (URL), <code>title</code> and <code>content</code> (plain-text caption).</td></tr>
					<tr><td><code>cardWidth</code></td><td><code>number</code></td><td><code>300</code></td><td>Maximum print width in pixels.</td></tr>
					<tr><td><code>cardHeight</code></td><td><code>number</code></td><td><code>400</code></td><td>Height at the requested width. The print usually shrinks proportionally in narrower containers.</td></tr>
					<tr><td><code>stackDirection</code></td><td><code>'ltr' | 'rtl'</code></td><td><code>'ltr'</code></td><td>Side the prints fan towards. Keyboard arrows and swipes follow the fan.</td></tr>
				</tbody>
			</table>
		{/snippet}
	</ComponentPageShell>
</div>

<style>
	.prints {
		/* No top padding: the shell's own padding already leaves room for the fan to peek upward. */
		padding: 0;
		border-radius: var(--r-2);
		background: radial-gradient(ellipse at 42% 14%, var(--surface-1), transparent 78%);
		text-align: center;
	}

	.cardstack-showcase :global(.cp-demo__shell) { padding: clamp(.5rem, 2vw, 1.25rem); }
	.prints :global(.readout) { text-align: start; }

	@media (max-width: 720px) {
		.cardstack-showcase :global(.cp-head) { padding-bottom: 1rem; margin-bottom: 1.25rem; }
		.cardstack-showcase :global(.cp-demo) { padding: .8rem; }
	}

	.edition {
		margin: 1.5rem 0 .25rem;
		color: var(--fg-2);
		font: 600 .68rem / 1.2 var(--font-mono);
		letter-spacing: .16em;
		text-transform: uppercase;
	}

	.edition span { margin-inline: .35em; }

	h3 {
		margin: 0;
		font: 700 clamp(1.05rem, 3vw, 1.75rem) / 1.15 Georgia, serif;
		color: var(--fg-1);
	}

	.variants {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
		gap: 1.25rem;
		margin-block: 1.25rem;
	}

	.variants section {
		border-block-start: 1px solid var(--border);
		padding-block-start: .85rem;
	}

	.variants p {
		margin: .3em 0 .5em;
		color: var(--fg-2);
		font-size: .85rem;
	}
</style>
