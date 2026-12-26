<script lang="ts">
	// Test bench for narrow-space fit. Each component is mounted alone inside a
	// 240px-wide box, the way a copied example lands in a phone-sized column.
	// The browser test (tests/narrow-screens.spec.ts) checks that none of them
	// is wider than the box. Choose one with ?c=orbitalring.
	import { page } from '$app/state';
	import OrbitalRing from '$lib/components/OrbitalRing.svelte';
	import MagnetGrid from '$lib/components/MagnetGrid.svelte';
	import RippleGrid from '$lib/components/RippleGrid.svelte';
	import WordCloud from '$lib/components/WordCloud.svelte';
	import CRTScreen from '$lib/components/CRTScreen.svelte';
	import ExpandableSankey from '$lib/components/ExpandableSankey.svelte';

	const which = $derived(page.url.searchParams.get('c') ?? '');
	// ?bare=1 drops the 240px box, so a component meets the bare phone window as a copied page would.
	const bare = $derived(page.url.searchParams.has('bare'));
	// ?w=200 sets the box width in px (default 240).
	const boxWidth = $derived(Number(page.url.searchParams.get('w')) || 240);
	const planets = [{ id: 1, label: 'A' }, { id: 2, label: 'B' }, { id: 3, label: 'C' }];
	const words = [
		{ text: 'svelte', weight: 30 },
		{ text: 'runes', weight: 22 },
		{ text: 'kit', weight: 18 },
		{ text: 'fast', weight: 14 }
	];
	const nodes = [
		{ id: 'a', label: 'Source' },
		{ id: 'b', label: 'Target' }
	];
	const links = [{ source: 'a', target: 'b', value: 5 }];
</script>

<div class={['bench', { bare }]} data-bench={which} style:width={bare ? undefined : `${boxWidth}px`}>
	{#if which === 'orbitalring'}
		<OrbitalRing items={planets}>
			{#snippet item(p)}<span>{p.label}</span>{/snippet}
		</OrbitalRing>
	{:else if which === 'magnetgrid'}
		<MagnetGrid cols={12} rows={4} />
	{:else if which === 'ripplegrid'}
		<RippleGrid cols={20} rows={4} />
	{:else if which === 'wordcloud'}
		<WordCloud {words} />
	{:else if which === 'crtscreen'}
		<CRTScreen><h1>SYSTEM ONLINE</h1></CRTScreen>
	{:else if which === 'sankey'}
		<ExpandableSankey {nodes} {links} label="Flows" height={200} />
	{/if}
</div>

<style>
	.bench {
		width: 240px;
		margin: 1rem;
	}

	.bench.bare {
		width: auto;
		margin: 0;
	}
</style>
