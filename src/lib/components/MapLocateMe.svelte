<!-- Find a device or pick a point by hand. Copy MapBasic alongside this file and install Leaflet. -->
<script module lang="ts">
	export type LatLng = { lat: number; lng: number };
	export interface MapLocateMeProps {
		center?: LatLng;
		zoom?: number;
		height?: number;
		locateZoom?: number;
		showAccuracyCircle?: boolean;
		enableHighAccuracy?: boolean;
		timeout?: number;
		maximumAge?: number;
		watchPosition?: boolean;
		buttonPosition?: 'topleft' | 'topright' | 'bottomleft' | 'bottomright';
		onPick?: (point: LatLng) => void;
		onLocate?: (result: GeolocationResult) => void;
		onError?: (error: GeolocationErrorType, message: string) => void;
		class?: string;
	}
	export interface GeolocationResult {
		position: LatLng;
		accuracy: number;
		altitude?: number;
		altitudeAccuracy?: number;
		heading?: number;
		speed?: number;
		timestamp: number;
	}
	export type GeolocationErrorType =
	| 'PERMISSION_DENIED'
	| 'POSITION_UNAVAILABLE'
	| 'TIMEOUT'
	| 'NOT_SUPPORTED';
</script>

<script lang="ts">
	import MapBasic, { type MapReady } from './MapBasic.svelte';
	import { onDestroy } from 'svelte';

	let {
		center, zoom, height = 400, locateZoom = 16, showAccuracyCircle = true,
		enableHighAccuracy = true, timeout = 10000, maximumAge = 0,
		watchPosition = false, buttonPosition = 'topright',
		onLocate, onPick, onError, class: className = ''
	}: MapLocateMeProps = $props();

	const messages = {
		PERMISSION_DENIED: 'Location access was denied. You can still choose a point on the map.',
		POSITION_UNAVAILABLE: 'Unable to determine your location. Choose a point or try again.',
		TIMEOUT: 'Location request timed out. Choose a point or try again.',
		NOT_SUPPORTED: 'This browser cannot locate you. Choose a point on the map.'
	};

	let point = $state.raw<LatLng>();
	let firstReading = $state.raw<LatLng>();
	let accuracy = $state<number>();
	let problem = $state('');
	let waiting = $state(false);
	let watchId = $state<number>();
	let request = 0;
	let basic = $state<MapBasic>();

	const attach: MapReady = (map, L) => {
		// A cached reading can arrive before the map is ready.
		$effect(() => {
			if (firstReading) basic?.setView(firstReading, locateZoom);
		});
		$effect(() => {
			if (!point) return;
			const pin = L.marker(point).addTo(map);
			const circle = showAccuracyCircle && accuracy !== undefined
				? L.circle(point, { radius: accuracy, className: 'accuracy-circle', fillOpacity: 0.15, weight: 2 }).addTo(map)
				: undefined;
			return () => {
				pin.remove();
				circle?.remove();
			};
		});
	};

	export function stopWatching() {
		// A one-off request can't be cancelled. Ignore callbacks from a previous request.
		request++;
		if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
		watchId = undefined;
		problem = '';
		waiting = false;
	}

	onDestroy(stopWatching);
	$effect(() => {
		if (!watchPosition && watchId !== undefined) stopWatching();
	});

	export function clearLocation() {
		stopWatching();
		point = undefined;
		firstReading = undefined;
		accuracy = undefined;
	}

	function fail(type: GeolocationErrorType) {
		// A timeout or lost signal can be followed by another reading on the same watch.
		if (watchId === undefined || type === 'PERMISSION_DENIED') {
			stopWatching();
			problem = messages[type];
		} else {
			problem = type === 'TIMEOUT' ? 'Reading timed out. Still tracking.' : 'Signal lost. Still tracking.';
		}
		onError?.(type, problem);
	}

	export function locateMe() {
		if (waiting || watchId !== undefined) return;
		if (!navigator.geolocation) return fail('NOT_SUPPORTED');

		const mine = ++request;
		waiting = true;
		problem = '';
		const options = { enableHighAccuracy, timeout, maximumAge };

		function found({ coords, timestamp }: GeolocationPosition) {
			if (mine !== request) return;
			problem = '';
			const position = { lat: coords.latitude, lng: coords.longitude };
			// Let people pan away without the next reading pulling them back.
			if (waiting) firstReading = position;
			waiting = false;
			point = position;
			accuracy = coords.accuracy;
			onLocate?.({
				position, timestamp, accuracy: coords.accuracy,
				altitude: coords.altitude ?? undefined,
				altitudeAccuracy: coords.altitudeAccuracy ?? undefined,
				heading: coords.heading ?? undefined,
				speed: coords.speed ?? undefined
			});
		}

		function failed(error: GeolocationPositionError) {
			if (mine !== request) return;
			fail(error.code === 1 ? 'PERMISSION_DENIED' : error.code === 3 ? 'TIMEOUT' : 'POSITION_UNAVAILABLE');
		}

		if (watchPosition) watchId = navigator.geolocation.watchPosition(found, failed, options);
		else navigator.geolocation.getCurrentPosition(found, failed, options);
	}

	function pick() {
		const centre = basic?.getMap()?.getCenter();
		if (!centre) return;
		clearLocation();
		point = { lat: centre.lat, lng: centre.lng };
		onPick?.(point);
	}
</script>

<div class="map-locate-container {className}">
	{#snippet actions()}
		<div class="locate-button-wrapper {buttonPosition}">
			{#if watchPosition}
				<button type="button" onclick={watchId === undefined ? locateMe : stopWatching}>
					{watchId === undefined ? 'Start tracking' : 'Stop tracking'}
				</button>
			{:else}
				<button type="button" aria-busy={waiting} onclick={locateMe}>
					{waiting ? 'Finding your location...' : accuracy !== undefined ? 'Find again' : 'Find my location'}
				</button>
			{/if}
			<button type="button" onclick={pick} disabled={!basic?.getMap()}>Use map centre</button>
		</div>
	{/snippet}
	{#if buttonPosition.startsWith('top')}{@render actions()}{/if}
	{#if problem}
		<div role="alert" class="locate-error">
			{problem}
			<button type="button" onclick={() => problem = ''}>Dismiss</button>
		</div>
	{/if}
	<div class="surface">
		<MapBasic bind:this={basic} {center} {zoom} {height} onReady={attach} />
		<span class="target" aria-hidden="true"></span>
	</div>
	{#if buttonPosition.startsWith('bottom')}{@render actions()}{/if}
	<p>Drag the map or use the arrow keys to line up the cross. Press Use map centre to choose it without sharing your device location.</p>
	<p role="status">
		{#if watchId !== undefined}Tracking. {:else if watchPosition}Tracking off. {/if}
		{#if point}
			{accuracy === undefined ? 'Chosen point' : 'Last reading'} · {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
			{#if accuracy !== undefined}<span>±{Math.round(accuracy)}m</span>{/if}
		{/if}
	</p>
</div>

<style>
	.map-locate-container {
		color-scheme: light dark;
		--mlm-accuracy-circle: light-dark(#1454b0, #73baff);
		background: light-dark(white, #161b25);
		color: light-dark(#182230, #f5f7ff);
		border-radius: 8px;
	}
	:global([data-theme='light']) .map-locate-container { color-scheme: light; }
	:global([data-theme='dark']) .map-locate-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .map-locate-container { color-scheme: light; }

	.locate-button-wrapper, .locate-error {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 8px;
	}
	.topright, .bottomright { justify-content: flex-end; }
	button {
		min-height: 44px;
		padding: 6px 12px;
		border: 1px solid currentColor;
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled { opacity: 0.55; cursor: default; }
	button:focus-visible { outline: 3px solid var(--mlm-accuracy-circle); outline-offset: 2px; }
	@media (hover: hover) {
		button:enabled:hover { background: light-dark(#e5edff, #293855); }
	}
	p { margin: 0; padding: 8px 12px; overflow-wrap: anywhere; }
	p:empty { display: none; }
	.surface { position: relative; }
	.surface :global(.accuracy-circle) {
		stroke: var(--mlm-accuracy-circle);
		fill: var(--mlm-accuracy-circle);
	}
	.target {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		pointer-events: none;
		filter: drop-shadow(0 0 2px white);
	}
	.target::before, .target::after {
		content: '';
		position: absolute;
		width: 20px;
		height: 2px;
		left: -10px;
		top: -1px;
		background: #102038;
		box-shadow: 0 0 0 1px white;
	}
	.target::after { transform: rotate(90deg); }
</style>
