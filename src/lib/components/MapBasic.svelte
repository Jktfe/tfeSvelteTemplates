<!-- A map with optional layers. Install leaflet and its types, then copy this file. -->
<script module lang="ts">
	import type { Map as LeafletMap } from 'leaflet';
	export interface MapTiles {
		url: string;
		credits: { label: string; href: string }[];
	}
	const openStreetMap: MapTiles = {
		url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
		credits: [{ label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' }]
	};

	export type MapReady = (map: LeafletMap, L: typeof import('leaflet')) => void | (() => void);

	import 'leaflet/dist/leaflet.css';
	import markerIconUrl from 'leaflet/dist/images/marker-icon.png';
	import markerIcon2xUrl from 'leaflet/dist/images/marker-icon-2x.png';
	import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';

	// Leaflet needs window. All maps share this import after mounting.
	let leafletLoader: Promise<typeof import('leaflet')> | undefined;

	function loadLeaflet(): Promise<typeof import('leaflet')> {
		return (leafletLoader ??= import('leaflet').then((L) => {
			// These are the full addresses of the marker pictures. Without the empty
			// path, Leaflet would add its own folder in front and find nothing.
			L.Icon.Default.imagePath = '';
			L.Icon.Default.mergeOptions({
				iconUrl: markerIconUrl,
				iconRetinaUrl: markerIcon2xUrl,
				shadowUrl: markerShadowUrl
			});
			return L;
		}));
	}
</script>

<script lang="ts">
	// The prop shapes live here, next to the component, so a reader who copies this
	// one file has everything they need.
	export interface MapBasicProps {
		center?: LatLng;
		zoom?: number;
		height?: number;
		enableScrollZoom?: boolean;
		showZoomControl?: boolean;
		onReady?: MapReady;
		tiles?: MapTiles;
		class?: string;
	}
	// The same shape as the one the site's shared types hold for other users;
	// kept here so this file stands on its own, and the two must stay identical.
	export interface LatLng {
		lat: number;
		lng: number;
	}
	import { onMount, untrack } from 'svelte';

	let {
		center = { lat: 51.5074, lng: -0.1278 },
		zoom = 13,
		height = 400,
		enableScrollZoom = true,
		showZoomControl = true,
		onReady,
		tiles = openStreetMap,
		class: className = ''
	}: MapBasicProps = $props();

	// Only changes to Leaflet's construction options should recreate the map.
	const wheel = $derived(enableScrollZoom);
	const controls = $derived(showZoomControl);
	const attach = $derived(onReady);
	let mapContainer: HTMLDivElement;
	let library = $state.raw<{ L: typeof import('leaflet') }>();
	let map = $state.raw<LeafletMap>();
	let view = $state<{ center: LatLng; zoom: number }>();
	const animate = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

	onMount(() => {
		loadLeaflet().then(L => { library = { L }; });
	});

	$effect(() => {
		const L = library?.L;
		if (!L) return;

		// Moving the view should not rebuild the map or discard its layers.
		const initial = untrack(() => ({ center: [center.lat, center.lng] as [number, number], zoom }));
		const motion = animate();
		const instance = L.map(mapContainer, {
			...initial,
			scrollWheelZoom: wheel,
			zoomControl: controls,
			attributionControl: true,
			zoomAnimation: motion,
			fadeAnimation: motion,
			markerZoomAnimation: motion
		});
		map = instance;

		// Replace the pictures and credits together, keeping pins and the current view.
		$effect(() => {
			const { url, credits } = tiles;
			if (!url.trim() || !credits?.length) throw new Error('Map tiles need a URL and a credit.');
			// Leaflet expects HTML. Build links with text labels so markup stays literal.
			const attribution = credits.map(({ label, href }) => {
				if (!label.trim() || !/^https?:\/\//i.test(href)) {
					throw new Error('Each map credit needs a label and an HTTP or HTTPS link.');
				}
				const link = document.createElement('a');
				link.href = href;
				link.textContent = label;
				return link.outerHTML;
			}).join(' · ');
			const layer = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(instance);
			return () => { layer.remove(); };
		});

		instance.on('moveend', () => {
			const { lat, lng } = instance.getCenter();
			view = { center: { lat, lng }, zoom: instance.getZoom() };
		});
		const watcher = new ResizeObserver(() => instance.invalidateSize());
		watcher.observe(mapContainer);

		// Nested effects clean up their layers before the map is removed.
		$effect(() => {
			instance.setView([center.lat, center.lng], zoom, { animate: animate() });
		});
		$effect(() => {
			const ready = attach;
			// Counting mounts in a callback must not cause the callback to run again.
			if (ready) return untrack(() => ready(instance, L));
		});

		return () => {
			watcher.disconnect();
			// Leaflet 1.9 leaves its 250ms zoom timer running after remove().
			// Clear its private flag so the timer skips the discarded map.
			(instance as LeafletMap & { _animatingZoom?: boolean })._animatingZoom = false;
			instance.remove();
			map = undefined;
			view = undefined;
		};
	});

	export function getMap() {
		return map;
	}

	export function getView() {
		return view ?? { center, zoom };
	}

	export function panTo(position: LatLng, newZoom?: number) {
		if (newZoom !== undefined) setView(position, newZoom);
		else map?.panTo([position.lat, position.lng], { animate: animate() });
	}

	export function setView(position: LatLng, newZoom: number) {
		map?.setView([position.lat, position.lng], newZoom, { animate: animate() });
	}
</script>

<div
	class="map-basic-container {className}"
	style="--map-height: {height}px"
	role="application"
	aria-label="Interactive map"
>
	<div bind:this={mapContainer} class="map-element"></div>
</div>

<style>
	.map-basic-container {
		position: relative;
		isolation: isolate;
		width: 100%;
		height: var(--map-height, 400px);
		border-radius: 8px;
		overflow: hidden;
		background-color: var(--map-canvas);
		color-scheme: light dark;
		--map-canvas: light-dark(#f0f0f0, #111827);
		--map-surface: light-dark(#ffffff, #1f2937);
		--map-surface-hover: light-dark(#f5f5f5, #374151);
		--map-fg: light-dark(#333333, #f3f4f6);
		--map-fg-muted: light-dark(#666666, #9ca3af);
		--map-link: light-dark(#146ef5, #60a5fa);
		--map-shadow: light-dark(rgba(0, 0, 0, 0.15), rgba(0, 0, 0, 0.5));
		--map-attribution-bg: light-dark(rgba(255, 255, 255, 0.85), rgba(17, 24, 39, 0.85));
		--map-attribution-fg: light-dark(#333333, #d1d5db);
	}
	:global([data-theme='light']) .map-basic-container { color-scheme: light; }
	:global([data-theme='dark']) .map-basic-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .map-basic-container { color-scheme: light; }

	/* Map element fills container */
	.map-element {
		width: 100%;
		height: 100%;
	}

	/* Ensure map controls have proper z-index */
	.map-basic-container :global(.leaflet-control-container) {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		pointer-events: none;
	}

	.map-basic-container :global(.leaflet-control) {
		pointer-events: auto;
	}

	/* Improve zoom control styling */
	.map-basic-container :global(.leaflet-control-zoom) {
		border: none !important;
		box-shadow: 0 2px 8px var(--map-shadow);
		border-radius: 8px;
		overflow: hidden;
	}

	.map-basic-container :global(.leaflet-control-zoom a) {
		width: 36px !important;
		height: 36px !important;
		line-height: 36px !important;
		font-size: 18px;
		color: var(--map-fg);
		background: var(--map-surface);
		border: none !important;
		transition: background-color 0.15s ease;
	}

	.map-basic-container :global(.leaflet-control-zoom a:hover) {
		background: var(--map-surface-hover);
	}

	.map-basic-container :global(.leaflet-control-zoom a:focus) {
		outline: 2px solid #146ef5;
		outline-offset: -2px;
	}

	/* Attribution styling */
	.map-basic-container :global(.leaflet-control-attribution) {
		background: var(--map-attribution-bg);
		color: var(--map-attribution-fg);
		padding: 2px 8px;
		font-size: 11px;
		border-radius: 4px 0 0 0;
	}

	/* Focus styles for accessibility */
	.map-basic-container :global(.leaflet-container:focus) {
		outline: 2px solid #146ef5;
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: reduce) {
		.map-basic-container :global(.leaflet-fade-anim .leaflet-tile),
		.map-basic-container :global(.leaflet-zoom-anim .leaflet-zoom-animated) {
			transition: none !important;
		}
	}

	.map-basic-container :global(.leaflet-popup-content-wrapper) {
		border-radius: 8px;
		box-shadow: 0 2px 12px var(--map-shadow);
	}
	.map-basic-container :global(.leaflet-popup-content) {
		margin: 12px 16px;
	}
	.map-basic-container :global(.leaflet-popup-content-wrapper),
	.map-basic-container :global(.leaflet-popup-tip) {
		background: var(--map-surface);
		color: var(--map-fg);
	}

	/* Leaflet's own colours only suit a light page. These keep its light
	   values, except the links, and add a dark partner for each. */
	.map-basic-container :global(.leaflet-control-attribution a) {
		color: var(--map-link);
	}

	.map-basic-container :global(.leaflet-container a.leaflet-popup-close-button) {
		color: var(--map-fg-muted);
	}

	/* Shown in the gaps while map tiles load. */
	.map-basic-container :global(.leaflet-container) {
		background: light-dark(#dddddd, #111827);
	}

	/* A zoom button that can go no further. */
	.map-basic-container :global(.leaflet-bar a.leaflet-disabled) {
		background: light-dark(#f4f4f4, #1f2937);
		color: light-dark(#bbbbbb, #6b7280);
	}

</style>
