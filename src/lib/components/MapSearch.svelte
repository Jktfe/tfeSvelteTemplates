<!-- A place search. Copy MapBasic alongside this file and pass a search function. -->
<script module lang="ts">
	/** Somewhere on the map. */
	export interface LatLng {
		lat: number;
		lng: number;
	}

	/** One place that was found. */
	export interface GeoSearchResult {
		displayName: string;
		position: LatLng;
		boundingBox?: [number, number, number, number]; // south, north, west, east
		type?: string; // "city", "road", "museum"…
		importance?: number;
	}
</script>

<script lang="ts">
	import MapBasic, { type MapReady } from './MapBasic.svelte';

	interface MapSearchProps {
		search: (words: string, limit: number) => Promise<GeoSearchResult[]>;
		center?: LatLng;
		zoom?: number;
		height?: number;
		placeholder?: string;
		maxResults?: number;
		onLocationSelect?: (place: GeoSearchResult) => void;
	}

	let {
		search,
		center = { lat: 51.5074, lng: -0.1278 },
		zoom = 13,
		height = 400,
		placeholder = 'Search for a location...',
		maxResults = 5,
		onLocationSelect
	}: MapSearchProps = $props();

	let words = $state('');
	let places = $state.raw<GeoSearchResult[]>([]);
	let message = $state('');

	let inputEl: HTMLInputElement;
	let answersEl: HTMLDivElement;
	let listEl = $state<HTMLUListElement>();
	let selected = $state.raw<GeoSearchResult>();

	// Goes up with every search, and when the list is closed. An answer that comes
	// back to find the number has changed is too late, so it's ignored.
	let turn = 0;

	// Searches already sent, so the same one is never sent twice.
	const remembered: Record<string, Promise<GeoSearchResult[]>> = {};

	async function find(event: SubmitEvent) {
		event.preventDefault();
		const wanted = words.trim();
		if (!wanted) return;

		const mine = ++turn;
		const key = `${maxResults} ${wanted.toLowerCase()}`;
		places = [];
		message = 'Searching…';

		try {
			if (!remembered[key]) remembered[key] = search(wanted, maxResults);
			const found = await remembered[key];
			if (mine !== turn) return;
			places = found;
			message =
				found.length === 0
					? `Nothing found for “${wanted}”.`
					: found.length === 1
						? '1 place found'
						: `${found.length} places found`;
		} catch (error) {
			console.error('MapSearch:', error);
			delete remembered[key]; // So you can try again.
			if (mine === turn) message = "The search didn't work. Please try again.";
		}
	}

	const attachSearch: MapReady = (map, L) => {
		const controls = L.control.zoom({ position: 'bottomright' }).addTo(map);

		// One pin at a time. Clear it on a new choice, an empty search or unmount.
		$effect(() => {
			const place = selected;
			if (!place) return;
			const name = document.createElement('strong');
			name.textContent = shortName(place);
			const pin = L.marker(place.position).addTo(map);
			pin.bindPopup(name, {
				autoPanPaddingTopLeft: [50, 80],
				autoPanPaddingBottomRight: [50, 50]
			}).openPopup();

			const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
			if (place.boundingBox) {
				const [south, north, west, east] = place.boundingBox;
				map.fitBounds([[south, west], [north, east]], { animate });
			} else {
				map.setView(place.position, 15, { animate });
			}

			return () => { pin.remove(); };
		});

		return () => { controls.remove(); };
	};

	function goTo(place: GeoSearchResult) {
		selected = { ...place };
		words = shortName(place);
		closeList();
		onLocationSelect?.(place);
	}

	const shortName = (place: GeoSearchResult) => place.displayName.split(',')[0];
	const restOfName = (place: GeoSearchResult) =>
		place.displayName.split(',').slice(1).join(',').trim();

	function closeList() {
		turn++;
		// Don't leave the keyboard on a button that is about to vanish.
		if (listEl?.contains(document.activeElement)) inputEl.focus();
		places = [];
		message = '';
	}

	/** The box was emptied, perhaps with the browser's own clear button. */
	function startAgain() {
		closeList();
		selected = undefined;
	}

	/** On a short map, make sure the part you can see is the name. */
	function showName(event: FocusEvent) {
		const place = event.currentTarget as HTMLButtonElement;
		if (!place.matches(':focus-visible')) return; // Never move under a mouse click.
		const name = place.querySelector<HTMLElement>('.name')!;
		requestAnimationFrame(() => answersEl.scrollTo(0, name.offsetTop - 4));
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && message) {
			event.preventDefault();
			closeList();
		}

		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (!step || !listEl) return;
		event.preventDefault();
		const stops = [inputEl, ...listEl.querySelectorAll('button')];
		const now = stops.indexOf(document.activeElement as HTMLButtonElement);
		stops[Math.min(Math.max(now + step, 0), stops.length - 1)].focus();
	}
</script>

<div class="map-search-container" style:height="{height}px">
	<div class="panel" role="search">
		<form onsubmit={find}>
			<input
				bind:this={inputEl}
				bind:value={words}
				oninput={() => !words && startAgain()}
				{onkeydown}
				type="search"
				enterkeyhint="search"
				autocomplete="off"
				aria-label="Search for a location"
				{placeholder}
				required
			/>
			<button class="go" aria-label="Search">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="11" cy="11" r="7" />
					<path d="m21 21-5-5" />
				</svg>
			</button>
		</form>

		<div bind:this={answersEl} class="answers">
			<p role="status">{message}</p>

			{#if places.length}
				<ul role="list" bind:this={listEl} aria-label="Places found">
					{#each places as place, i (i)}
						<li>
							<button class="place" onclick={() => goTo(place)} onfocus={showName} {onkeydown}>
								<span class="name">{shortName(place)}</span>
								{#if place.type}<span class="type">{place.type.replaceAll('_', ' ')}</span>{/if}
								<span class="address">{restOfName(place)}</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>

	<MapBasic {center} {zoom} {height} showZoomControl={false} onReady={attachSearch} />
</div>

<style>
	/* Colours: a light and a dark value for each. See docs/THEMING.md. */
	.map-search-container {
		color-scheme: light dark;
		--map-canvas: light-dark(#f0f0f0, #111827);
		--map-surface: light-dark(#ffffff, #1f2937);
		--map-surface-hover: light-dark(#f5f5f5, #374151);
		--map-fg: light-dark(#333333, #f3f4f6);
		--map-fg-muted: light-dark(#666666, #9ca3af);
		--map-divider: light-dark(#f0f0f0, #374151);
		--map-link: light-dark(#146ef5, #60a5fa);
		--map-shadow: light-dark(rgba(0, 0, 0, 0.15), rgba(0, 0, 0, 0.5));
	}
	:global([data-theme='light']) .map-search-container { color-scheme: light; }
	:global([data-theme='dark']) .map-search-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .map-search-container { color-scheme: light; }


	.map-search-container {
		position: relative;
		isolation: isolate; /* Keeps the search box from covering your page's menus. */
		overflow: hidden;
		border-radius: 8px;
		background: var(--map-canvas);
	}

	.map-search-container :global(.map-basic-container) {
		height: 100%;
	}

	/* The search box and the places. Never taller than the map, so a long list
	   scrolls instead of being cut off. */
	.panel {
		position: absolute;
		z-index: 1;
		inset: 12px 12px auto;
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-width: 25rem;
		max-height: calc(100% - 52px); /* Leave room for the map credit. */
		color: var(--map-fg);
	}

	form,
	.answers {
		border-radius: 8px;
		background: var(--map-surface);
		box-shadow: 0 2px 8px var(--map-shadow);
	}

	form {
		flex: none;
		display: flex;
	}

	input {
		flex: 1;
		min-width: 0;
		padding: min(0.7rem, 12px) 0.4rem min(0.7rem, 12px) 1rem;
		border: 0;
		border-radius: 8px;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 1rem; /* Any smaller and iPhones zoom in. */
	}

	input::placeholder {
		color: var(--map-fg-muted);
		opacity: 1;
	}

	button {
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.go {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.9rem;
		border-radius: 8px;
	}

	.go svg {
		width: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.answers {
		position: relative; /* So offsetTop is measured from here. */
		min-height: 0;
		overflow-y: auto;
	}

	p {
		margin: 0;
		font-size: 0.875rem;
		overflow-wrap: anywhere;
	}

	p:not(:empty) {
		padding: 0.5rem 1rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		border-top: 1px solid var(--map-divider);
	}

	.place {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 0.75rem;
		width: 100%;
		padding: 0.6rem 1rem;
		text-align: start;
		overflow-wrap: anywhere;
	}

	/* The kind of place drops below the name when large text needs the room. */
	.name {
		flex: 1 1 6rem;
		font-weight: 600;
	}

	.type,
	.address {
		color: var(--map-fg-muted);
		font-size: 0.8125rem;
	}

	.type::first-letter {
		text-transform: uppercase;
	}

	.address {
		flex-basis: 100%;
	}

	:is(.go, .place):hover {
		background: var(--map-surface-hover);
	}

	:is(input, button):focus-visible {
		outline: 3px solid var(--map-link);
		outline-offset: -3px;
	}
</style>
