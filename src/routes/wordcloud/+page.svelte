<script lang="ts">
	import WordCloud from '$lib/components/WordCloud.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/wordcloud')!;
	const list = (text: string) => text.split(', ').map((word, index) => ({ text: word, weight: Math.round(90 / (index + 1.2)) }));

	const breakfast = list('coffee, toast, porridge, eggs, tea, marmalade, pancakes, bacon, juice, yoghurt, banana, muesli, crumpets, honey, waffles, berries, beans, croissant, mushrooms, jam');
	const poster = list('summer, music, dancing, sunshine, friends, stars, tents, laughter, sunset, singing, campfire, midnight');
	const topics = list('design, travel, food, science, history, gardens, films, books, cycling, space, football, maps')
		.map((word) => ({ ...word, href: `#${word.text}` }));
	const feelings = list('happy, curious, sleepy, hopeful, brave, calm, silly, proud, hungry, excited');
	let picked = $state('');
</script>

<svelte:head><title>WordCloud — TFE / Svelte Templates</title></svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS', 'Text']}
	codeExplanation="Each word's size comes from its weight. The browser lays them out like a paragraph, so they wrap and never overlap.">
	{#snippet demo()}
		<section>
			<h3>What's for breakfast?</h3>
			<WordCloud words={breakfast} label="Breakfast foods, by votes" />
		</section>
		<section class="poster">
			<h3>A festival poster</h3>
			<WordCloud words={poster} turn maxSize={76} label="Festival words" palette={['#ffe08a', '#ff9ecf', '#8ce9ff', '#ffffff']} />
		</section>
		<section>
			<h3>Words that are links</h3>
			<WordCloud words={topics} maxSize={52} label="Browse by topic" />
		</section>
		<section>
			<h3>Pick how you feel</h3>
			<WordCloud words={feelings} label="Feelings" onWordClick={(word) => (picked = word.text)} />
			<p aria-live="polite">{picked ? `You're feeling ${picked}.` : 'Press a word.'}</p>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>words</code></td><td>{'{ text, weight, href? }[]'}</td><td>—</td><td>The words. A bigger <code>weight</code> makes a bigger word, and <code>href</code> makes it a link.</td></tr>
				<tr><td><code>minSize</code></td><td>number</td><td>16</td><td>Text size of the lightest word, in pixels.</td></tr>
				<tr><td><code>maxSize</code></td><td>number</td><td>64</td><td>Text size of the heaviest word, in pixels.</td></tr>
				<tr><td><code>palette</code></td><td>string[]</td><td>Five colours</td><td>Your own colours, used in turn.</td></tr>
				<tr><td><code>turn</code></td><td>boolean</td><td>false</td><td>Stand every third word on its side.</td></tr>
				<tr><td><code>onWordClick</code></td><td>(word) =&gt; void</td><td>—</td><td>Makes the words buttons, and tells you which was pressed.</td></tr>
				<tr><td><code>label</code></td><td>string</td><td>Word cloud</td><td>What the cloud shows, for screen readers.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	section { margin-block-end: 2.5rem; }
	h3 { margin: 0 0 1rem; color: var(--fg-1); font: 700 clamp(1.2rem, 3.4vw, 1.8rem) Georgia, serif; text-align: center; }
	.poster { padding: 2rem 1rem; border-radius: 12px; background: linear-gradient(160deg, #3b1d6e, #8c2a5b); }
	.poster h3 { color: #fff; }
	p { margin: 1rem 0 0; color: var(--fg-2); text-align: center; }
</style>
