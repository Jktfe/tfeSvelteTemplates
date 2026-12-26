<!-- Compare places with shaded regions, bubbles or spikes and a matching list.
     Start with <GeoMap {geojson} {data} /> and match each data ID to an area code. -->
<script module lang="ts">
	import type { FeatureCollection } from 'geojson';

	export interface Place {
		id: string | number;
		name?: string;
		value?: number | null;
		long?: number;
		lat?: number;
	}

	export interface GeoMapProps {
		geojson?: FeatureCollection; // Area boundaries, optional behind points.
		data: Place[]; // One row per place, with a unique ID.
		mode?: 'regions' | 'bubbles' | 'spikes'; // Shade areas or mark coordinates.
		idField?: string; // Feature property that matches each row's ID.
		nameField?: string; // Feature property to read as the area name.
		label?: string; // Accessible title, including the units.
		format?: (value: number) => string; // Display numbers in the list, readout and key.
		onSelect?: (place: Place) => void; // Called when someone chooses a place.
	}
</script>

<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { geoArea, geoMercator, geoPath } from 'd3-geo';
	import type { Geometry, Position } from 'geojson';

	let { geojson, data, mode = 'regions', idField = 'id', nameField = 'name',
		label = 'Map', format = (n) => n.toLocaleString('en-GB'), onSelect }: GeoMapProps = $props();

	// D3 reads a counterclockwise outline as the rest of the world. Reverse it
	// and its holes together, without changing the caller's GeoJSON.
	function orient(rings: Position[][]) {
		if (!rings.length || geoArea({ type: 'Polygon', coordinates: [rings[0]] }) <= 2 * Math.PI) return rings;
		return rings.map(ring => ring.slice().reverse());
	}

	function outline(shape: Geometry): Geometry {
		if (shape.type === 'Polygon') return { type: 'Polygon', coordinates: orient(shape.coordinates) };
		if (shape.type === 'MultiPolygon') return { type: 'MultiPolygon', coordinates: shape.coordinates.map(orient) };
		return shape;
	}

	const land = $derived((geojson?.features ?? []).filter(f => f.geometry).map(f => {
		const id = f.properties?.[idField] ?? f.id;
		return { id, name: String(f.properties?.[nameField] ?? id ?? 'Unnamed region'), shape: outline(f.geometry) };
	}));

	function coordinates(place?: Place): [number, number] | null {
		const { long, lat } = place ?? {};
		return long != null && lat != null && Math.abs(long) <= 180 && Math.abs(lat) < 90 ? [long, lat] : null;
	}

	const places = $derived.by(() => {
		if (mode !== 'regions') return data.map(p => ({ ...p, name: p.name ?? String(p.id) }));
		const values = new Map(data.map(p => [String(p.id), p]));
		return land.map(({ id, name }): Place => {
			const match = id == null ? undefined : values.get(String(id));
			return { ...match, id: match?.id ?? id ?? name, name: match?.name ?? name };
		});
	});

	// Check the join once per data change, never on hover or selection.
	$effect(() => {
		const ids = data.map(place => String(place.id));
		const seen = new SvelteSet<string>();
		const duplicates = [];
		for (const id of ids) {
			if (seen.has(id)) duplicates.push(id);
			seen.add(id);
		}
		const problems = [];
		if (duplicates.length) problems.push('Duplicate IDs: ' + duplicates.join(', '));
		if (mode === 'regions' && data.length) {
			if (!land.length) problems.push('Supply boundaries or use mode="bubbles" or mode="spikes" for points.');
			else {
				const codes = new Set(land.map(area => String(area.id)));
				const unmatched = ids.filter(id => !codes.has(id));
				if (unmatched.length) problems.push('No matching region for: ' + unmatched.join(', '));
			}
		}
		if (problems.length) console.warn('GeoMap: ' + problems.join(' · '));
	});

	// Fit both the outlines and the points, leaving headroom for the tallest spike.
	const projection = $derived.by(() => {
		const shapes = land.map(item => item.shape);
		if (mode !== 'regions') {
			for (const place of places) {
				const point = coordinates(place);
				if (point) shapes.push({ type: 'Point', coordinates: point });
			}
		}
		const map = geoMercator().fitExtent([[30, mode === 'spikes' ? 80 : 30], [370, 370]],
			{ type: 'GeometryCollection', geometries: shapes });
		// A single point has no width or height to fit.
		if (!Number.isFinite(map.scale()) || map.scale() <= 0) {
			return geoMercator().center(places.map(coordinates).find(point => point !== null) ?? [0, 0]).translate([200, 200]);
		}
		return map;
	});
	const pathFor = $derived(geoPath(projection));
	const paths = $derived(land.map(item => pathFor(item.shape)));

	const rows = $derived(places.map((place, index) => {
		const number = place.value != null && Number.isFinite(place.value) ? place.value : null;
		// A loss still belongs in the list, but it has no circle area or spike height.
		const value = number !== null && number >= 0 ? number : null;
		const point = coordinates(place);
		const [x, y] = (point && projection(point)) || [NaN, NaN];
		return { place, index, value, x, y, text: number === null ? 'No data' : format(number) };
	}));
	const maximum = $derived(rows.reduce((max, row) => Math.max(max, row.value ?? 0), 0));
	// Darken the blue as the number grows, just like the key.
	function shade(value: number | null) {
		return `hsl(198 65% ${92 - fraction(value) * 68}%)`;
	}

	// Share of the maximum, or zero when there is no positive value.
	function fraction(value: number | null) {
		return maximum ? (value ?? 0) / maximum : 0;
	}

	// Paint small circles last, and southern spikes in front of northern ones.
	const marks = $derived(rows.filter(row => Number.isFinite(row.x) && Number.isFinite(row.y))
		.sort((a, b) => mode === 'bubbles' ? (b.value ?? 0) - (a.value ?? 0) : a.y - b.y));

	// Keep the chosen place when a parent reorders the data.
	let picked = $state<Place['id'] | null>(null);
	let preview = $state<Place['id'] | null>(null);
	const current = $derived(rows.find(row => row.place.id === (preview ?? picked)));
	const active = $derived(current?.index);

	function choose(index: number) {
		picked = rows[index].place.id;
		preview = null;
		onSelect?.(rows[index].place);
	}

	// Each shape has a matching native button. Delegate clicks so the SVG
	// doesn't add a second set of keyboard stops.
	function mapEvents(svg: SVGSVGElement) {
		function indexOf(event: MouseEvent) {
			const node = (event.target as Element).closest('[data-place]');
			return node ? Number(node.getAttribute('data-place')) : null;
		}
		svg.onclick = event => {
			const index = indexOf(event);
			if (index !== null) choose(index);
		};
		svg.onpointermove = event => {
			if (event.pointerType !== 'mouse') return;
			const index = indexOf(event);
			preview = index === null ? null : rows[index].place.id;
		};
		svg.onpointerleave = () => preview = null;
	}
</script>

<section class="geo-map" aria-label={label}>
	{#if rows.length}
		<div class="layout">
			<div class="plot">
				<svg viewBox="0 0 400 400" aria-hidden="true" {@attach mapEvents}>
					{#each paths as path, i (i)}
						<path d={path} data-place={mode === 'regions' ? i : undefined}
							class={mode !== 'regions' ? 'land' : rows[i].value === null ? 'missing' : 'region'}
							fill={mode === 'regions' ? shade(rows[i].value) : undefined} />
					{/each}
					{#if mode === 'regions'}
						{#if active !== undefined}<path class="geo-chosen" d={paths[active]} />{/if}
					{:else}
						{#each marks as mark (mark.index)}
							<g transform={`translate(${mark.x},${mark.y})`} data-place={mark.index}>
								<circle r="12" fill="transparent" stroke="none" />
								{#if mark.value === null}
									<path d="M-4,-4L4,4M4,-4L-4,4" stroke="currentColor" stroke-width="2" />
								{:else if mark.value === 0}
									<circle r="4" fill="none" stroke="currentColor" stroke-width="2" />
								{:else if mode === 'bubbles'}
									<circle class="mark" r={24 * Math.sqrt(fraction(mark.value))} />
								{:else}
									<path class="mark" d={`M-6,0 L0,${-72 * fraction(mark.value)} L6,0 Z`} />
								{/if}
							</g>
						{/each}
						{#if current && Number.isFinite(current.x)}
							<circle class="geo-chosen" cx={current.x} cy={current.y} r={mode === 'bubbles' ? 6 + 24 * Math.sqrt(fraction(current.value)) : 10} />
						{/if}
					{/if}
				</svg>
				<div class="key">
					{#if mode === 'regions' && maximum}
						{format(0)} <span style:background={`linear-gradient(to right, ${shade(0)}, ${shade(maximum)})`}></span> {format(maximum)}
					{:else if mode !== 'regions'}
						{mode === 'bubbles' ? 'Circle area' : 'Spike height'} shows the value
					{/if}
					{#if rows.some(row => row.value === null)}
						<small>{mode === 'regions' ? 'Grey' : '×'} = No data{rows.some(row => Number(row.place.value) < 0) ? ' or below zero' : ''}</small>
					{/if}
				</div>
				<p role="status">{current ? `${current.place.name} · ${current.text}` : 'Choose a place on the map or in the list'}</p>
			</div>
			<ul role="list">
				{#each rows as row (row.index)}
					<li>
						<button type="button" aria-pressed={picked === row.place.id}
							onfocus={() => preview = row.place.id} onblur={() => preview = null}
							onclick={() => choose(row.index)}>
							{row.place.name} <strong>{row.text}</strong>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{:else}
		<p>No places to show</p>
	{/if}
</section>

<style>
	.geo-map {
		container-type: inline-size;
		color-scheme: light dark;
		--geo-land-fill: light-dark(#e0e8ef, #344455);
		--geo-no-data: light-dark(#a5a5a5, #737373);
		--geo-edge: light-dark(#fff, #111b29);
		overflow-wrap: anywhere;
	}
	:global([data-theme='light']) .geo-map { color-scheme: light; }
	:global([data-theme='dark']) .geo-map { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .geo-map { color-scheme: light; }
	.layout { display: grid; gap: 1rem; align-items: start; }
	@container (min-width: 38rem) {
		.layout { grid-template-columns: 1.35fr 1fr; }
		.plot { position: sticky; top: 4rem; }
	}
	.plot { min-width: 0; text-align: center; }
	svg { display: block; width: 100%; max-width: 29rem; margin: auto; }
	[data-place] { cursor: pointer; }
	.land, .region, .missing, .mark { stroke: var(--geo-edge); stroke-width: 1.3; }
	.land { fill: var(--geo-land-fill); }
	.missing { fill: var(--geo-no-data); }
	.mark { fill: light-dark(#12658e, #61d0f4); fill-opacity: 0.87; }
	.geo-chosen {
		fill: none;
		stroke: currentColor;
		stroke-width: 3;
		filter: drop-shadow(0 0 1px var(--geo-edge));
		pointer-events: none;
	}
	.key { display: flex; align-items: center; justify-content: center; gap: .6rem; font-size: .85rem; flex-wrap: wrap; }
	.key span { width: 5rem; height: .65rem; border-radius: 1rem; }
	p { margin: .6rem 0 0; min-height: 3em; line-height: 1.5; }
	ul { list-style: none; padding: 4px; margin: 0; min-width: 0; }
	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: .75rem;
		width: 100%;
		min-height: 44px;
		padding: .55rem .75rem;
		box-sizing: border-box;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		border: 0;
		border-inline-start: 4px solid transparent;
		border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent);
		cursor: pointer;
	}
	strong { font-variant-numeric: tabular-nums; }
	button[aria-pressed='true'] {
		background: var(--geo-land-fill);
		border-inline-start-color: currentColor;
	}
	@media (forced-colors: active) {
		.key span, svg { forced-color-adjust: none; }
		.geo-chosen { stroke: Highlight; }
		button { border-inline-start-color: Canvas; }
		button[aria-pressed='true'] { border-inline-start-color: Highlight; }
	}
	button:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
	@media (hover: hover) {
		button:hover { text-decoration: underline; }
	}
</style>
