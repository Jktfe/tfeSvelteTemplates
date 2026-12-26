<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import GeoMap from '$lib/components/GeoMap.svelte';

	let { data } = $props();
	const shell = catalogShellPropsForSlug('/geo')!;
	const views = ['regions', 'bubbles', 'spikes'] as const;
	let mode = $state<(typeof views)[number]>('regions');

	const regions = [
		{ id: 'E12000001', value: 23 },
		{ id: 'E12000002', value: 15 },
		{ id: 'E12000003', value: 9 },
		{ id: 'E12000004', value: 19 },
		{ id: 'E12000005', value: 31 },
		{ id: 'E12000006', value: 12 },
		{ id: 'E12000007', value: 0 },
		{ id: 'E12000008', value: 18 },
		{ id: 'E12000009', value: null }
	];
	const cities = [
		{ id: 'bfs', name: 'Belfast', long: -5.93, lat: 54.6, value: 18 },
		{ id: 'bhx', name: 'Birmingham', long: -1.9, lat: 52.49, value: 35 },
		{ id: 'cwl', name: 'Cardiff', long: -3.18, lat: 51.48, value: 14 },
		{ id: 'edi', name: 'Edinburgh', long: -3.19, lat: 55.95, value: 21 },
		{ id: 'inv', name: 'Inverness', long: -4.22, lat: 57.48, value: 7 },
		{ id: 'lon', name: 'London', long: -0.13, lat: 51.51, value: 0 },
		{ id: 'man', name: 'Manchester', long: -2.24, lat: 53.48, value: 16 },
		{ id: 'ncl', name: 'Newcastle', long: -1.61, lat: 54.98, value: 24 },
		{ id: 'ply', name: 'Plymouth', long: -4.14, lat: 50.38, value: null }
	];
</script>

<svelte:head>
	<title>GeoViz — TFE / Svelte Templates</title>
	<meta name="description" content="Shade regions or draw bubbles and spikes on a map with an accessible list of places." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'D3 geo', 'SVG', 'GeoJSON']}
	codeExplanation="Match numbers to boundary codes for regions, or give each place a longitude and latitude for bubbles and spikes. The map and the list use the same numbers."
>
	{#snippet demo()}
		<div class="survey">
			<h2>Which {mode === 'regions' ? 'region' : 'city'} says “sorry” the most?</h2>
			<p>Apologies heard in one hour at a revolving door. All figures are made up.</p>
			<div role="group" aria-label="Map view">
				{#each views as view (view)}
					<button type="button" aria-pressed={mode === view} onclick={() => mode = view}>{view}</button>
				{/each}
			</div>
			{#if mode === 'regions'}
				<GeoMap geojson={data.geojson} idField="RGN22CD" nameField="RGN22NM"
					data={regions} label="Apologies per hour by English region" />
			{:else}
				<GeoMap geojson={data.countriesGeojson} data={cities} {mode} label="Apologies per hour by UK city" />
			{/if}
			<p>London recorded zero. In {mode === 'regions' ? 'the South West' : 'Plymouth'}, our researcher is still in the door.</p>
			<p class="credit">
				Source: Office for National Statistics licensed under the
				<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v.3.0</a><br />
				Contains OS data © Crown copyright and database right 2022
			</p>
		</div>
	{/snippet}
</ComponentPageShell>

<style>
	.survey { width: 100%; max-width: 52rem; margin: auto; }
	h2 { font-size: clamp(1.25rem, 3vw, 1.75rem); line-height: 1.2; font-weight: 650; }
	p { font-size: .925rem; line-height: 1.5; margin-top: .55rem; }
	[role='group'] { display: flex; gap: .4rem; flex-wrap: wrap; margin: 1rem 0; }
	button {
		padding: .45rem .75rem;
		min-height: 44px;
		border: 1px solid var(--border);
		border-radius: 2rem;
		text-transform: capitalize;
		font-size: .875rem;
	}
	button[aria-pressed='true'] { background: var(--fg-1); color: var(--surface); }
	button:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }
	@media (forced-colors: active) {
		button[aria-pressed='true'] { text-decoration: underline; border-color: Highlight; }
	}
	.credit { margin-top: 1rem; font-size: .8125rem; color: var(--fg-2); }
	a { text-decoration: underline; }
</style>
