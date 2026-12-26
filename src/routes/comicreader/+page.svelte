<!-- The ComicReader demo: "The Night Off", eight painted panels. The words are HTML, so they stay sharp when you zoom in. -->
<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import ComicReader from '$lib/components/ComicReader.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/comicreader')!;
</script>

<svelte:head><title>ComicReader — TFE / Svelte Templates</title></svelte:head>

<!-- Most pictures are 1200 by 800. The two wide ones say so. -->
{#snippet picture(number: number, alt: string, width = 1200, height = 800)}
	<img src={asset(`/img/comic/night-off-${number}.webp`)} {alt} {width} {height} />
{/snippet}

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS', 'Story']}
	codeExplanation="The page is an ordinary grid of panels, with the words as real text on top of each picture. To read one, CSS zooms the whole page in and glides it across.">
	{#snippet demo()}
		<div class="desk">
			<h3>The Night Off</h3>
			<ComicReader title="The Night Off">
				<figure class="wide">
					{@render picture(1, 'A lighthouse on a black rock in a gale, its beam the only warm thing in sight.', 1600, 533)}
					<figcaption class="top">Forty years, and not one night off.</figcaption>
				</figure>
				<figure>
					{@render picture(2, 'By lamplight, a white-haired woman in a navy coat laces her boots. One day on the calendar is ringed in gold.')}
					<figcaption class="top">Tonight she was taking one.</figcaption>
				</figure>
				<figure>
					{@render picture(3, 'The great lamp, gone out, with a note tucked into its brass frame.')}
					<figcaption class="top">Back by morning.</figcaption>
				</figure>
				<figure>
					{@render picture(4, 'From high above, a tiny rowing boat with one small lantern on an enormous calm sea.')}
					<figcaption class="bottom">She’d always wondered what it looked like from out here.</figcaption>
				</figure>
				<figure>
					{@render picture(5, 'Beside the boat, far too large, one calm eye has opened under the water.')}
					<p class="say whale top"><span class="unseen">The whale:&nbsp;</span>“Excuse me.”</p>
				</figure>
				<figure class="wide">
					{@render picture(6, 'In the moonlight a whale lies alongside the boat, a hundred times its size. She looks up, not frightened.', 1600, 533)}
					<p class="say top"><span class="unseen">The keeper:&nbsp;</span>“Is it your night off too?”</p>
				</figure>
				<figure>
					{@render picture(7, 'Side by side on flat, starry water, she holds out the cup from her flask to the whale.')}
					<p class="say top"><span class="unseen">The keeper:&nbsp;</span>“Milk?”</p>
					<p class="say whale bottom end"><span class="unseen">The whale:&nbsp;</span>“Krill, if you’ve got any.”</p>
				</figure>
				<figure class="dawn">
					{@render picture(8, 'Dawn, gold on the sea. The lighthouse is lit again, and far out there’s a whale’s tail.')}
					<figcaption class="bottom">Same time next year.</figcaption>
				</figure>
			</ComicReader>
			<p class="hint">Press an arrow, tap a panel, or swipe. On a keyboard, use ← and →, and Esc for the whole page.</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>children</code></td><td>Snippet</td><td>—</td><td>The panels, in reading order. Everything directly inside is a panel.</td></tr>
				<tr><td><code>title</code></td><td>string</td><td>Comic</td><td>The comic's name, for screen readers.</td></tr>
				<tr><td><code>panel</code></td><td>number</td><td>-1</td><td>Which panel is showing, counting from 0. -1 is the whole page. Use <code>bind:panel</code> to follow or change it.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.desk { --comic-ink: #10151f; --comic-paper: #fbf7ee; --comic-count: var(--fg-2); max-inline-size: 48rem; margin-inline: auto; }
	h3 { margin: 0 0 1rem; color: var(--fg-1); font: 400 clamp(2rem, 7vw, 3rem) / 1.1 Georgia, serif; text-align: center; }
	figure { position: relative; overflow: clip; background: #10151f; }
	.wide { grid-column: span 6; }
	/* The dawn sea is bright, so it's shaded a little under the words. */
	.dawn::after { content: ''; position: absolute; inset: 70% 0 0; background: linear-gradient(transparent, rgb(16 21 31 / .75)); }
	.dawn figcaption { z-index: 1; }
	img { display: block; inline-size: 100%; block-size: auto; }
	/* cqi sizes the words with the page, so zooming in makes them comfortable to read. */
	figcaption, .say { position: absolute; margin: 0; max-inline-size: 70%; color: #f4f1ea; font: 2.2cqi/1.3 Georgia, serif; text-wrap: balance; text-shadow: 0 0 .4em #10151f, 0 0 .2em #10151f, 0 1px 2px #10151f; }
	.say { font-style: italic; }
	.whale { font-size: 2.7cqi; }
	/* A wide panel is hardly zoomed on a phone, so its words mustn't shrink as far. */
	.wide :is(figcaption, .say) { font-size: max(2.3cqi, 13.5px); }
	/* With room to spare, its words are bigger, as the camera zooms in less on these. */
	@container (min-width: 30rem) { .wide :is(figcaption, .say) { font-size: 3.4cqi; } }
	.top { inset-block-start: 1.4cqi; inset-inline-start: 1.6cqi; }
	.bottom { inset-block-end: 1.4cqi; inset-inline-start: 1.6cqi; }
	.bottom.end { inset-inline: auto 1.6cqi; text-align: end; }
	.unseen { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	.hint { margin: .75rem 0 0; color: var(--fg-2); font-size: .85rem; text-align: center; }
</style>
