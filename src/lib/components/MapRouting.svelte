<!-- Draw a trip between two pins. Copy MapBasic, install Leaflet and supply a route function. -->
<script module lang="ts">
	/** Somewhere on the map. The name is shown if there is one. */
	export interface Place {
		lat: number;
		lng: number;
		name?: string;
	}

	export type RoutingProfile = 'driving' | 'cycling' | 'walking';

	/** One line of the directions, such as "Turn left onto Strand". */
	export interface RouteStep {
		instruction: string;
		distance: number; // metres
	}

	export interface RouteResult {
		coordinates: { lat: number; lng: number }[]; // the line to draw
		distance: number; // metres
		duration: number; // seconds
		steps?: RouteStep[];
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { LeafletMouseEvent, Marker } from 'leaflet';
	import MapBasic, { type MapReady } from './MapBasic.svelte';

	interface MapRoutingProps {
		route: (from: Place, to: Place, mode: RoutingProfile) => Promise<RouteResult>;
		origin?: Place;
		destination?: Place;
		modes?: RoutingProfile[];
		profile?: RoutingProfile;
		center?: Place;
		zoom?: number;
		height?: number;
		editable?: boolean;
		showInstructions?: boolean;
		routeColor?: string;
		onRouteCalculated?: (route: RouteResult) => void;
		onRouteError?: (message: string) => void;
	}

	let {
		route,
		origin = $bindable(),
		destination = $bindable(),
		modes = ['driving'],
		profile = $bindable(modes[0]),
		center = { lat: 51.5074, lng: -0.1278 },
		zoom = 13,
		height = 500,
		editable = true,
		showInstructions = true,
		routeColor = '#146ef5',
		onRouteCalculated,
		onRouteError
	}: MapRoutingProps = $props();

	const uid = $props.id();
	const modeNames = { driving: 'Drive', cycling: 'Cycle', walking: 'Walk' };

	let result = $state.raw<RouteResult>();
	let message = $state('');

	// Which pin the next click places: the one someone chose to move, or else
	// whichever is missing.
	let moving = $state<'A' | 'B'>();
	const next = $derived(
		!editable ? undefined : (moving ?? (!origin ? 'A' : !destination ? 'B' : undefined))
	);

	let basic = $state<MapBasic>();
	const start = untrack(() => origin ?? destination ?? center);
	const fix = '<a href="https://www.openstreetmap.org/fixthemap">Fix the map</a>';

	const attach: MapReady = (map, L) => {
		const place = (event: LeafletMouseEvent) => putPin(event.latlng);
		map.on('click', place);
		map.attributionControl.addAttribution(fix);

		$effect(() => {
			const pins: Marker[] = [];

			for (const [letter, place] of [['A', origin], ['B', destination]] as const) {
				if (!place) continue;
				const pin = L.marker([place.lat, place.lng], {
					icon: L.divIcon({ className: `route-pin pin-${letter}`, html: letter, iconSize: [32, 40], iconAnchor: [16, 40] }),
					draggable: editable,
					keyboard: false // The buttons beside the map do this job.
				}).addTo(map);
				pin.on('dragend', () => putPin(pin.getLatLng(), letter));
				pins.push(pin);
			}

			return () => pins.forEach((pin) => pin.remove());
		});

		$effect(() => {
			if (!result) return;
			const line = L.polyline(result.coordinates, {
				className: 'route-line', color: routeColor, weight: 6, interactive: false
			}).addTo(map);
			// Give CSS a path length of one so it can draw any route from start to finish.
			line.getElement()?.setAttribute('pathLength', '1');

			// MapBasic reports size changes. Fit immediately so a second resize can't interrupt.
			const fit = () => map.fitBounds(line.getBounds(), { padding: [40, 40], animate: false });
			fit();
			map.on('resize', fit);
			return () => {
				map.off('resize', fit);
				line.remove();
			};
		});

		return () => {
			map.off('click', place);
			map.attributionControl.removeAttribution(fix);
		};
	};

	// Ask for a route whenever A, B or the way of travelling changes.
	const trip = $derived(
		origin && destination
			? [origin.lat, origin.lng, destination.lat, destination.lng, profile].join()
			: ''
	);

	$effect(() => {
		let late = false;
		result = undefined;
		message = trip && 'Finding the way…';
		if (trip) untrack(find);

		async function find() {
			try {
				const found = await route(origin!, destination!, profile);
				if (late) return;
				result = found;
				message = `${howLong(found.duration)}, ${howFar(found.distance)}`;
				onRouteCalculated?.(found);
			} catch (error) {
				if (late) return;
				message = 'No route was found. Try moving A or B.';
				onRouteError?.(error instanceof Error ? error.message : String(error));
			}
		}

		// Something changed while we were waiting, so this answer is no use now.
		return () => (late = true);
	});

	function putPin({ lat, lng }: { lat: number; lng: number }, letter = next) {
		if (letter === 'A') origin = { lat, lng };
		if (letter === 'B') destination = { lat, lng };
		if (letter) moving = undefined;
	}

	const moves: Partial<Record<'A' | 'B', HTMLButtonElement>> = {};

	async function useCentre(event: MouseEvent) {
		const point = basic?.getMap()?.getCenter();
		const letter = next;
		if (!point || !letter) return;
		const focused = event.currentTarget === document.activeElement;
		putPin(point);
		// Keep focus here for the second pin. When the button disappears, return to Move.
		if (focused && !next) {
			await tick();
			moves[letter]?.focus();
		}
	}

	function swap() {
		[origin, destination] = [destination, origin];
	}

	function clear(event: MouseEvent) {
		if (event.currentTarget === document.activeElement) basic?.getMap()?.getContainer().focus();
		origin = destination = moving = undefined;
	}

	const nameOf = (place: Place) => place.name ?? `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`;

	function howFar(metres: number) {
		return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;
	}

	function howLong(seconds: number) {
		const minutes = Math.max(1, Math.round(seconds / 60));
		const hours = Math.floor(minutes / 60);
		return hours ? `${hours} hr ${minutes % 60} min` : `${minutes} min`;
	}
</script>

<div class="map-routing-container" style:--map-height="{height}px">
	<div class="layout">
		<div class={['map-box', { placing: next }]}>
			<MapBasic bind:this={basic} center={start} {zoom} {height} onReady={attach} />
		</div>

		<div class="panel">
			{#if modes.length > 1}
				<fieldset>
					<legend>Travel by</legend>
					{#each modes as mode (mode)}
						<label>
							<input type="radio" name="{uid}-mode" value={mode} bind:group={profile} />
							{modeNames[mode]}
						</label>
					{/each}
				</fieldset>
			{/if}

			<ol role="list" class="places">
				{#each [['A', origin, 'Start'], ['B', destination, 'End']] as const as [letter, place, label] (letter)}
					<li>
						<span class="letter pin-{letter}" aria-hidden="true">{letter}</span>
						<span class="place">
							<span class="label">{label}</span>
							{place ? nameOf(place) : 'Not chosen yet'}
						</span>
						{#if editable && place}
							<button
								type="button"
								bind:this={moves[letter]}
								aria-label="Move {letter}"
								aria-pressed={moving === letter}
								onclick={() => (moving = moving === letter ? undefined : letter)}
							>
								Move
							</button>
						{/if}
					</li>
				{/each}
			</ol>

			{#if next}
				<div class="hint">
					<p>Click the map to place {next}, or move the map and:</p>
					<button type="button" disabled={!basic?.getMap()} onclick={useCentre}>
						Use the middle of the map
					</button>
				</div>
			{/if}

			{#if editable && (origin || destination)}
				<div class="buttons">
					<button type="button" onclick={swap}>Swap A and B</button>
					<button type="button" onclick={clear}>Clear</button>
				</div>
			{/if}

			<p class={['answer', { found: result }]} role="status">{message}</p>

			{#if showInstructions && result?.steps?.length}
				<details>
					<summary>Directions</summary>
					<ol role="list" class="steps">
						{#each result.steps as step, i (i)}
							<li>
								{step.instruction}
								{#if step.distance}<span class="label">{howFar(step.distance)}</span>{/if}
							</li>
						{/each}
					</ol>
				</details>
			{/if}
		</div>
	</div>
</div>

<style>
	/* Colours: a light and a dark value for each. See docs/THEMING.md. */
	.map-routing-container {
		color-scheme: light dark;
		--mr-surface: light-dark(#ffffff, #1f2329);
		--mr-hover: light-dark(#f1f4f8, #2f353e);
		--mr-text: light-dark(#1f2933, #f1f5f9);
		--mr-muted: light-dark(#59636f, #a8b3c2);
		--mr-line: light-dark(#d9dee5, #3d4550);
		--mr-accent: light-dark(#1d62d8, #8ab8ff);
		--mr-origin: #15803d;
		--mr-destination: #c62828;

		container-type: inline-size;
		overflow: hidden;
		border: 1px solid var(--mr-line);
		border-radius: 12px;
		background: var(--mr-surface);
		color: var(--mr-text);
	}
	:global([data-theme='light']) .map-routing-container { color-scheme: light; }
	:global([data-theme='dark']) .map-routing-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .map-routing-container { color-scheme: light; }

	.panel {
		display: grid;
		align-content: start;
		gap: 1rem;
		padding: 1rem;
		overflow-wrap: anywhere;
	}

	/* Side by side when this component, not the screen, has the room. */
	@container (min-width: 42rem) {
		.layout {
			display: grid;
			grid-template-columns: 1fr 18rem;
			height: var(--map-height);
		}

		.panel {
			overflow-y: auto;
		}
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	fieldset label {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding-block: 0.25rem;
		cursor: pointer;
	}

	input {
		width: 1.1rem;
		height: 1.1rem;
		margin: 0;
		accent-color: var(--mr-accent);
	}

	legend,
	.label {
		color: var(--mr-muted);
		font-size: 0.8125rem;
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.places {
		display: grid;
		gap: 0.75rem;
	}

	.places li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	.letter {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		color: #ffffff;
		font-weight: 700;
	}

	.place {
		flex: 1 1 6rem;
	}

	.label {
		display: block;
	}

	p {
		margin: 0;
	}

	button {
		min-height: 2.75rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--mr-line);
		border-radius: 8px;
		background: var(--mr-surface);
		color: inherit;
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
	}

	@media (hover: hover) {
		button:hover { background: var(--mr-hover); }
	}

	button[aria-pressed='true'] {
		border-color: var(--mr-accent);
		box-shadow: inset 0 0 0 1px var(--mr-accent);
	}

	:is(button, input, summary):focus-visible {
		outline: 3px solid var(--mr-accent);
		outline-offset: 2px;
	}

	.hint {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
		padding: 0.75rem;
		border-radius: 8px;
		background: var(--mr-hover);
		font-size: 0.875rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.answer:empty {
		display: none;
	}

	.answer.found {
		font-size: 1.25rem;
		font-weight: 700;
	}

	summary {
		padding-block: 0.25rem;
		font-weight: 600;
		cursor: pointer;
	}

	.steps li {
		padding-block: 0.6rem;
		border-top: 1px solid var(--mr-line);
	}

	/* Leaflet makes the pins and the line, so these have to be :global. */
	.pin-A,
	.map-box :global(.pin-A) {
		background: var(--mr-origin);
	}

	.pin-B,
	.map-box :global(.pin-B) {
		background: var(--mr-destination);
	}

	/* A box with a point at the bottom. */
	.map-box :global(.route-pin) {
		display: grid;
		place-items: center;
		padding-bottom: 8px;
		clip-path: polygon(0 0, 100% 0, 100% 80%, 66% 80%, 50% 100%, 34% 80%, 0 80%);
		color: #ffffff;
		font: 700 1rem / 1 system-ui, sans-serif;
	}

	.placing :global(.leaflet-container) {
		cursor: crosshair;
	}

	@media (prefers-reduced-motion: no-preference) {
		.map-box :global(.route-line) {
			animation: draw 1.2s ease-out;
		}
	}

	@keyframes draw {
		from {
			stroke-dasharray: 1;
			stroke-dashoffset: 1;
		}
		to {
			stroke-dasharray: 1;
			stroke-dashoffset: 0;
		}
	}
</style>
