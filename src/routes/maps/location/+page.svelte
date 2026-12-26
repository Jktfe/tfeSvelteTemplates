<script lang="ts">
	import { browser } from '$app/environment';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import MapLocateMe from '$lib/components/MapLocateMe.svelte';
	import MapRouting, {
		type Place,
		type RouteResult,
		type RoutingProfile
	} from '$lib/components/MapRouting.svelte';
	import sampleRoutes from './sample-routes.json';
	import { DEFAULT_MAP_CENTER } from '$lib/constants';

	const shell = catalogShellPropsForSlug('/maps/location')!;

	type Variant = 'locate' | 'watch' | 'accuracy' | 'routing';
	let activeExample = $state<Variant>('locate');

	let watchSamples = $state(0);

	const trafalgarSquare: Place = { lat: 51.50796, lng: -0.12803, name: 'Trafalgar Square' };
	const stPauls: Place = { lat: 51.51385, lng: -0.09839, name: "St Paul's Cathedral" };
	let routeOrigin = $state<Place | undefined>(trafalgarSquare);
	let routeDestination = $state<Place | undefined>(stPauls);

	// The demo knows one real trip, saved earlier, so trying it out sends nothing
	// to anyone. Between any other two places it draws a straight line.
	const metresPerSecond = { driving: 8, cycling: 4.2, walking: 1.3 };

	async function sampleRoute(from: Place, to: Place, mode: RoutingProfile): Promise<RouteResult> {
		if (from.name === trafalgarSquare.name && to.name === stPauls.name) return sampleRoutes[mode];

		const metresPerDegree = 111_320;
		const north = (to.lat - from.lat) * metresPerDegree;
		const east = (to.lng - from.lng) * metresPerDegree * Math.cos((from.lat * Math.PI) / 180);
		const distance = Math.hypot(north, east);
		return { coordinates: [from, to], distance, duration: distance / metresPerSecond[mode] };
	}

	const codeExplanation =
		'Use the centre of the map to pick a meeting point, or ask the browser for your position. Only Start tracking requests updates. The routing example uses a saved journey.';
</script>

<svelte:head>
	<title>Location Services — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Geolocation and routing for Svelte 5: locate-me with accuracy radius, plus the way from A to B by car, bike or foot."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Leaflet', 'Geolocation API', 'Routing', 'HTTPS required']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="loc-demo">
			<div class="loc-demo__tabs" role="tablist" aria-label="Location component variants">
				<button type="button" role="tab" class={['loc-demo__tab', { active: activeExample === 'locate' }]} aria-selected={activeExample === 'locate'} onclick={() => (activeExample = 'locate')}>Locate me</button>
				<button type="button" role="tab" class={['loc-demo__tab', { active: activeExample === 'watch' }]} aria-selected={activeExample === 'watch'} onclick={() => { if (activeExample !== 'watch') watchSamples = 0; activeExample = 'watch'; }}>Watch position</button>
				<button type="button" role="tab" class={['loc-demo__tab', { active: activeExample === 'accuracy' }]} aria-selected={activeExample === 'accuracy'} onclick={() => (activeExample = 'accuracy')}>Accuracy ±</button>
				<button type="button" role="tab" class={['loc-demo__tab', { active: activeExample === 'routing' }]} aria-selected={activeExample === 'routing'} onclick={() => (activeExample = 'routing')}>Routing</button>
			</div>

			<p class="loc-demo__hint">
				{#if activeExample === 'locate'}
					Meet by the fountain, or was it the other fountain? Pick a meeting point without giving away where you are.
				{:else if activeExample === 'watch'}
					Start tracking to centre the map once. As you move, the pin follows you. Stop tracking leaves it in place.
				{:else if activeExample === 'accuracy'}
					This time we ask for a lower-power reading. The circle shows the uncertainty the browser reports.
				{:else}
					Try each way of travelling, or drag A and B. This demo knows one real trip, so anywhere else gets a straight line. On your site, you choose the routing service.
				{/if}
			</p>

			<div class="map-stage">
				{#if browser}
					{#if activeExample !== 'routing'}
						{#key activeExample}
							<MapLocateMe
								center={DEFAULT_MAP_CENTER}
								height={320}
								watchPosition={activeExample === 'watch'}
								enableHighAccuracy={activeExample !== 'accuracy'}
								locateZoom={activeExample === 'accuracy' ? 14 : 16}
								onLocate={() => { if (activeExample === 'watch') watchSamples++; }}
							/>
						{/key}
					{:else}
						<MapRouting
							route={sampleRoute}
							modes={['walking', 'cycling', 'driving']}
							bind:origin={routeOrigin}
							bind:destination={routeDestination}
							height={460}
						/>
					{/if}
				{:else}
					<div class="map-stage__placeholder">Loading map…</div>
				{/if}
			</div>

			{#if activeExample === 'watch'}
				<p class="loc-demo__hint">Readings this visit · {watchSamples}</p>
			{/if}

			<div class="loc-recipes">
				<h3 class="loc-recipes__title">Recipes</h3>
				<ul class="loc-recipes__list">
					<li>
						<strong>"Find me on a map" page.</strong> Default <code>MapLocateMe</code> with <code>showAccuracyCircle</code>. Best for one-shot lookups (delivery address, "stores near me").
					</li>
					<li>
						<strong>Live navigation.</strong> Add <code>watchPosition</code> to count readings. Give people a way to stop at any time.
					</li>
					<li>
						<strong>GPS confidence visualisation.</strong> Set <code>enableHighAccuracy={'{false}'}</code> to let the device choose a lower-power reading. Helpful for explaining "GPS works, but it isn't perfect" in an onboarding flow.
					</li>
					<li>
						<strong>Permission-denied state.</strong> Listen for <code>onError</code> with type <code>PERMISSION_DENIED</code> and render a non-blocking explainer + retry button. Don't auto-prompt — browsers throttle repeated requests.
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
					<th>MapLocateMe</th>
					<th>MapRouting</th>
				</tr>
			</thead>
			<tbody>
				<tr><td>Find user location</td><td>Yes (Geolocation API)</td><td>—</td></tr>
				<tr><td>Accuracy circle</td><td>Yes</td><td>—</td></tr>
				<tr><td>Real-time tracking</td><td>Optional (watchPosition)</td><td>—</td></tr>
				<tr><td>Markers</td><td>One chosen point or device reading</td><td>Two (A / B)</td></tr>
				<tr><td>Route polyline</td><td>—</td><td>Yes</td></tr>
				<tr><td>Turn-by-turn steps</td><td>—</td><td>Yes</td></tr>
				<tr><td>External API</td><td>Browser only</td><td>A routing service you choose</td></tr>
				<tr><td>HTTPS / localhost required</td><td>Yes</td><td>No</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.loc-demo {
		display: grid;
		gap: 14px;
	}
	.loc-demo__tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	.loc-demo__tab {
		min-height: 44px;
		flex: 1 1 130px;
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
	.loc-demo__tab:hover {
		color: var(--fg-1);
		background: var(--surface-2);
	}
	.loc-demo__tab.active {
		color: var(--fg-1);
		background: var(--bg);
		border-color: var(--border);
	}
	.loc-demo__hint {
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
		min-height: 460px;
		contain: layout paint;
		transform: translateZ(0);
	}
	.map-stage__placeholder {
		display: grid;
		place-items: center;
		min-height: 460px;
		color: var(--fg-2);
		font-size: 14px;
	}
	.loc-recipes {
		padding: 16px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
	.loc-recipes__title {
		margin: 0 0 10px;
		font-size: 14px;
		font-weight: 700;
		color: var(--fg-1);
	}
	.loc-recipes__list {
		margin: 0;
		padding-left: 18px;
		display: grid;
		gap: 10px;
		font-size: 13px;
		line-height: 1.55;
		color: var(--fg-2);
	}
	.loc-recipes__list strong {
		color: var(--fg-1);
	}
	.loc-recipes__list code {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
	}
</style>
