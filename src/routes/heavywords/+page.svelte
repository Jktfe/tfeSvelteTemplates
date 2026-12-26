<!-- The HeavyWords demo: a menu, a diet and a pair of scales. -->
<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import HeavyWords from '$lib/components/HeavyWords.svelte';

	const shell = catalogShellPropsForSlug('/heavywords')!;

	const codeExplanation =
		"Every letter is told how heavy it is, as a number from 0 to 1. The nearer your pointer, the heavier it is. CSS does the rest: it makes the letter that much bolder, and lets it drop by that much. Each letter always keeps enough room for its boldest self, so its neighbours stay where they are.";
</script>

<svelte:head>
	<title>HeavyWords — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Text', 'Pointer', 'Variable font']} {codeExplanation}>
	{#snippet demo()}
		<div class="hw">
			<section class="menu">
				<p class="dish"><HeavyWords text="A light lunch" /></p>
				<p class="small">Two leaves and a pea. Please don’t stare, it goes straight to the letters.</p>
			</section>

			<section class="diet">
				<p class="promise"><HeavyWords text="Just a small slice, said everybody, for the third time." reach={3} /></p>
			</section>

			<section>
				<p class="scales"><HeavyWords text="These scales are wrong." /></p>
				<p class="small">This is Georgia, which only comes in light and bold. So it changes all at once, but it still sags.</p>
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
				<tr><td><code>reach</code></td><td><code>number</code></td><td><code>2.5</code></td><td>How far the weight spreads. 1 is as far as the words are tall.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.hw {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
		color: var(--fg-1);
	}
	.hw section {
		container-type: inline-size;
	}
	.hw p {
		margin: 0;
		color: inherit;
	}
	.hw .small {
		margin-top: 0.75rem;
		font: italic 1.125rem/1.5 Georgia, serif;
	}

	/* A menu, the same by day and by night. */
	.menu {
		padding: clamp(3rem, 12vw, 6rem) clamp(1.5rem, 8vw, 4rem);
		border: 1px solid #d8cfbd;
		outline: 1px solid #a87b2d;
		outline-offset: -0.75rem;
		background: #fbf7ee;
		color: #10151f;
		text-align: center;
	}
	.dish {
		font: 400 min(6rem, 14cqi) / 1.1 var(--font-sans);
		letter-spacing: -0.02em;
	}

	.diet {
		padding: clamp(1.5rem, 6vw, 3rem);
		background: #10151f;
		color: #d9b45b;
	}
	.promise {
		font: 400 clamp(1.75rem, 8cqi, 3.5rem) / 1.1 var(--font-sans);
	}

	.scales {
		font: 400 clamp(1.75rem, 8cqi, 3.25rem) / 1.2 Georgia, serif;
	}
</style>
