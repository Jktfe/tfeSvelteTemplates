<script lang="ts">
	import { browser } from '$app/environment';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import MapBasic from '$lib/components/MapBasic.svelte';
	import MapSearch from '$lib/components/MapSearch.svelte';
	import MapMarkers from '$lib/components/MapMarkers.svelte';
	import { DEFAULT_MAP_CENTER } from '$lib/constants';
	import type { GeoSearchResult } from '$lib/components/MapSearch.svelte';
	import type { MapMarker } from '$lib/components/MapMarkers.svelte';

	let { data } = $props();
	const shell = catalogShellPropsForSlug('/maps')!;

	type Variant = 'basic' | 'search' | 'markers' | 'picnic' | 'dense' | 'mobile' | 'compact';
	let activeExample = $state<Variant>('basic');
	let picnic = $state<MapMarker[]>([
		{ id: 1, title: 'Where Dad said to meet', position: { lat: 51.506, lng: -0.159 } },
		{ id: 2, title: 'Where Dad actually is', position: { lat: 51.504, lng: -0.165 } }
	]);
	let lastSearchResult = $state<GeoSearchResult | null>(null);

	// ---------------------------------------------------------------------------
	// Dense marker fixture — 50 synthetic markers spread around central London.
	// We seed deterministically so the layout doesn't jitter between renders.
	// ---------------------------------------------------------------------------
	function seededRandom(seed: number): () => number {
		let s = seed >>> 0;
		return () => {
			s = (s * 1664525 + 1013904223) >>> 0;
			return s / 0xffffffff;
		};
	}

	function buildDenseMarkers(): MapMarker[] {
		const rand = seededRandom(42);
		const categories = ['cafe', 'museum', 'park', 'bookshop', 'transport'];
		const baseLat = 51.5074;
		const baseLng = -0.1278;
		const out: MapMarker[] = [...data.markers]; // include real landmarks
		for (let i = 0; i < 50; i++) {
			const cat = categories[i % categories.length];
			out.push({
				id: 10_000 + i,
				position: {
					// Spread roughly within Zone 1
					lat: baseLat + (rand() - 0.5) * 0.08,
					lng: baseLng + (rand() - 0.5) * 0.16
				},
				title: `${cat[0].toUpperCase() + cat.slice(1)} #${i + 1}`,
				description: `Auto-generated ${cat} marker for the dense-markers demo.`,
				category: cat
			});
		}
		return out;
	}

	const denseMarkers = buildDenseMarkers();

	// The demo only knows these places, so trying it out sends nothing to anyone.
	const samplePlaces: [name: string, lat: number, lng: number][] = [
		['London, England, United Kingdom', 51.5074, -0.1278],
		['London, Ontario, Canada', 42.9849, -81.2453],
		['New London, Connecticut, United States', 41.3557, -72.0995],
		['London, Kentucky, United States', 37.129, -84.0833],
		['London, Ohio, United States', 39.8864, -83.4483],
		['Londonderry, Northern Ireland, United Kingdom', 54.9966, -7.3086],
		['Paris, France', 48.8566, 2.3522],
		['Paris, Texas, United States', 33.6609, -95.5555],
		['Nairobi, Kenya', -1.2864, 36.8172],
		['Sydney, New South Wales, Australia', -33.8688, 151.2093],
		['Tokyo, Japan', 35.6762, 139.6503]
	];

	async function searchSamples(words: string, limit: number): Promise<GeoSearchResult[]> {
		return samplePlaces
			.filter(([name]) => name.toLowerCase().includes(words.toLowerCase()))
			.slice(0, limit)
			.map(([displayName, lat, lng]) => ({
				displayName,
				position: { lat, lng },
				boundingBox: [lat - 0.08, lat + 0.08, lng - 0.12, lng + 0.12],
				type: 'city'
			}));
	}

	function handleLocationSelect(result: GeoSearchResult): void {
		lastSearchResult = result;
	}

	function handleMarkerClick(marker: MapMarker): void {
		console.log('[Maps Demo] Marker clicked:', marker.title);
	}

	const codeExplanation =
		'Each map component wraps Leaflet behind a typed Svelte 5 surface. MapBasic mounts a tile layer plus pan/zoom; MapSearch finds places when you press Enter, using the search service you give it; MapMarkers filters places by category and, when you set editable, lets visitors add, drag, rename and delete pins, syncing via $bindable state. Leaflet only runs client-side, so the demo is gated on `browser` from $app/environment.';
</script>

<svelte:head>
	<title>Maps — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Leaflet-powered Svelte 5 maps: basic display, location search, database markers, and editable pins."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Leaflet', 'OpenStreetMap', 'Geocoding', 'Database-aware']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="map-demo">
			<div class="map-demo__tabs" role="tablist" aria-label="Map component variants">
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'basic' }]} aria-selected={activeExample === 'basic'} onclick={() => (activeExample = 'basic')}>MapBasic</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'search' }]} aria-selected={activeExample === 'search'} onclick={() => (activeExample = 'search')}>MapSearch</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'markers' }]} aria-selected={activeExample === 'markers'} onclick={() => (activeExample = 'markers')}>MapMarkers</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'picnic' }]} aria-selected={activeExample === 'picnic'} onclick={() => (activeExample = 'picnic')}>Add and edit pins</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'dense' }]} aria-selected={activeExample === 'dense'} onclick={() => (activeExample = 'dense')}>Dense markers</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'mobile' }]} aria-selected={activeExample === 'mobile'} onclick={() => (activeExample = 'mobile')}>Mobile 9:16</button>
				<button type="button" role="tab" class={['map-demo__tab', { active: activeExample === 'compact' }]} aria-selected={activeExample === 'compact'} onclick={() => (activeExample = 'compact')}>Minimap</button>
			</div>

			<p class="map-demo__hint">
				{#if activeExample === 'basic'}
					Pan and zoom an OpenStreetMap-tiled map. Drag, scroll, or use the on-screen controls.
				{:else if activeExample === 'search'}
					Type a place and press Enter, then pick one to go there. This demo knows eleven places; on your site, you choose the search service.
				{:else if activeExample === 'markers'}
					{data.markers.length} UK landmarks loaded {data.usingDatabase ? 'from the database' : 'from the static fallback'}. Filter by category.
				{:else if activeExample === 'picnic'}
					Dad has the rug. We have the sandwiches. Add a pin where we should meet, or edit either of Dad’s. Changes stay on this page.
				{:else if activeExample === 'dense'}
					{denseMarkers.length} markers in central London — the {data.markers.length} landmark fixtures plus 50 synthetic café / museum / park / bookshop / transport pins. Use the category chips to filter.
				{:else if activeExample === 'mobile'}
					Try the zoom buttons in a phone frame. The map credit stays at the bottom.
				{:else}
					A 320×240 minimap pattern — zoom buttons hidden, scroll-zoom disabled. Drop one of these into a sidebar or a card-footer to give context without stealing focus.
				{/if}
			</p>

			<div
				class={['map-stage', { 'map-stage--mobile': activeExample === 'mobile', 'map-stage--compact': activeExample === 'compact' }]}
			>
				{#if browser}
					{#if activeExample === 'basic'}
						<MapBasic center={DEFAULT_MAP_CENTER} zoom={13} height={460} enableScrollZoom showZoomControl />
					{:else if activeExample === 'search'}
						<MapSearch
							search={searchSamples}
							center={DEFAULT_MAP_CENTER}
							zoom={10}
							height={460}
							placeholder="Try London or Paris"
							maxResults={6}
							onLocationSelect={handleLocationSelect}
						/>
						{#if lastSearchResult}
							<div class="map-demo__readout">
								<strong>Selected:</strong>
								{lastSearchResult.displayName.split(',').slice(0, 2).join(',')}
								<span class="map-demo__coords">
									({lastSearchResult.position.lat.toFixed(4)}, {lastSearchResult.position.lng.toFixed(4)})
								</span>
							</div>
						{/if}
					{:else if activeExample === 'markers'}
						<MapMarkers markers={data.markers} height={460} showCategories onMarkerClick={handleMarkerClick} />
					{:else if activeExample === 'picnic'}
						<MapMarkers bind:markers={picnic} editable height={360} />
					{:else if activeExample === 'dense'}
						<MapMarkers
							markers={denseMarkers}
							center={DEFAULT_MAP_CENTER}
							zoom={12}
							height={520}
							showCategories
							onMarkerClick={handleMarkerClick}
						/>
					{:else if activeExample === 'mobile'}
						<div class="map-stage__phone">
							<MapBasic
								center={DEFAULT_MAP_CENTER}
								zoom={13}
								enableScrollZoom
								showZoomControl
							/>
						</div>
					{:else}
						<div class="map-stage__minimap">
							<MapBasic
								center={DEFAULT_MAP_CENTER}
								zoom={11}
								height={240}
								enableScrollZoom={false}
								showZoomControl={false}
							/>
						</div>
					{/if}
				{:else}
					<div class="map-stage__placeholder">Loading map…</div>
				{/if}
			</div>

			<div class="map-recipes">
				<h3 class="map-recipes__title">Recipes</h3>
				<ul class="map-recipes__list">
					<li>
						<strong>Static "where we are" minimap.</strong> Use <code>MapBasic</code> with <code>height={'{240}'}</code>, <code>enableScrollZoom={'{false}'}</code>, <code>showZoomControl={'{false}'}</code>. Drop into the footer of a contact card.
					</li>
					<li>
						<strong>Dense category map.</strong> Pass dozens of markers to <code>MapMarkers</code> with <code>showCategories</code> and let users filter. For hundreds of pins, consider clustering them before passing them in.
					</li>
					<li>
						<strong>Mobile portrait stage.</strong> Fit <code>MapBasic</code> to the height of the frame so the credit stays in view.
					</li>
					<li>
						<strong>Changing map suppliers.</strong> Give MapBasic one <code>tiles</code> setting with the tile URL and all required credits.
					</li>
				</ul>
			</div>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Feature</th>
					<th>MapBasic</th>
					<th>MapSearch</th>
					<th>MapMarkers</th>
				</tr>
			</thead>
			<tbody>
				<tr><td>Pan &amp; zoom</td><td>Yes</td><td>Yes</td><td>Yes</td></tr>
				<tr><td>Search for a place</td><td>—</td><td>Yes</td><td>—</td></tr>
				<tr><td>Multiple markers</td><td>—</td><td>Single</td><td>Yes</td></tr>
				<tr><td>Category filtering</td><td>—</td><td>—</td><td>Yes</td></tr>
				<tr><td>Add, drag, rename and delete pins</td><td>—</td><td>—</td><td>With <code>editable</code></td></tr>
				<tr><td>Database-backed</td><td>—</td><td>—</td><td>Yes</td></tr>
				<tr><td>Best for</td><td>Static display</td><td>Place lookup</td><td>Showing or collecting places</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.map-demo {
		display: grid;
		gap: 14px;
	}
	.map-demo__tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	.map-demo__tab {
		min-height: 44px;
		flex: 1 1 110px;
		padding: 8px 12px;
		font-size: 13px;
		font-weight: 600;
		color: var(--fg-2);
		background: transparent;
		border: 1px solid transparent;
		border-radius: var(--r-1);
		cursor: pointer;
		transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
	}
	.map-demo__tab:hover {
		color: var(--fg-1);
		background: var(--surface-2);
	}
	.map-demo__tab.active {
		color: var(--fg-1);
		background: var(--bg);
		border-color: var(--border);
	}
	.map-demo__hint {
		margin: 0;
		font-size: 13px;
		color: var(--fg-2);
		line-height: 1.5;
	}
	.map-stage {
		position: relative;
		border-radius: var(--r-2);
		overflow: hidden;
		border: 1px solid var(--border);
		background: var(--surface);
		contain: layout paint;
		transform: translateZ(0);
	}
	.map-stage--mobile,
	.map-stage--compact {
		display: grid;
		place-items: center;
		padding: 16px;
		background: linear-gradient(180deg, var(--surface), var(--surface-2));
	}
	.map-stage__phone {
		position: relative;
		width: min(360px, 100%);
		aspect-ratio: 9 / 16;
		max-height: 720px;
		border-radius: 28px;
		overflow: hidden;
		border: 8px solid #111;
		box-shadow: 0 14px 28px rgba(0, 0, 0, 0.18);
	}
	.map-stage__phone :global(.map-basic-container) {
		position: absolute;
		inset: 0;
		height: auto;
	}
	.map-stage__minimap {
		width: min(320px, 100%);
		border-radius: var(--r-1);
		overflow: hidden;
		border: 1px solid var(--border);
	}
	.map-stage__placeholder {
		display: grid;
		place-items: center;
		min-height: 460px;
		color: var(--fg-2);
		font-size: 14px;
	}
	.map-demo__readout {
		margin-top: 12px;
		padding: 10px 14px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		font-size: 13px;
		color: var(--fg-1);
	}
	.map-demo__coords {
		margin-left: 6px;
		color: var(--fg-2);
		font-family: var(--font-mono, ui-monospace, monospace);
	}
	.map-recipes {
		padding: 16px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	.map-recipes__title {
		margin: 0 0 10px;
		font-size: 14px;
		font-weight: 700;
		color: var(--fg-1);
	}
	.map-recipes__list {
		margin: 0;
		padding-left: 18px;
		display: grid;
		gap: 10px;
		font-size: 13px;
		line-height: 1.55;
		color: var(--fg-2);
	}
	.map-recipes__list strong {
		color: var(--fg-1);
	}
	.map-recipes__list code {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
	}
</style>
