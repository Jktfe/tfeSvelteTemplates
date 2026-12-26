<!-- Filter places or edit your own pins. Install Leaflet and copy MapBasic beside this file. -->
<script module lang="ts">
	export interface MapMarker {
		id: number;
		position: LatLng;
		title: string;
		description?: string;
		category?: string;
		/** Kept so that places saved in a database keep it. It doesn't change the pin. */
		iconType?: 'default' | 'pin' | 'circle' | 'custom';
		imageUrl?: string;
		metadata?: MapMarkerMetadata;
	}
	export interface LatLng {
		lat: number;
		lng: number;
	}
	export interface MapMarkerMetadata {
		address?: string;
		phone?: string;
		website?: string;
		hours?: string;
		rating?: number;
		tags?: string[];
	}

	export interface MapMarkersProps {
		markers?: MapMarker[];
		center?: LatLng;
		zoom?: number;
		height?: number;
		editable?: boolean;
		showCategories?: boolean;
		onMarkerClick?: (marker: MapMarker) => void;
	}
</script>

<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import type { LeafletMouseEvent } from 'leaflet';
	import MapBasic, { type MapReady } from './MapBasic.svelte';

	let {
		markers = $bindable([]), center, zoom, height = 500,
		editable = false, showCategories = true, onMarkerClick
	}: MapMarkersProps = $props();

	let basic = $state<MapBasic>();
	let filter = $state('');
	const counts = $derived.by(() => {
		const totals = new SvelteMap<string, number>();
		for (const { category } of markers) {
			if (category) totals.set(category, (totals.get(category) ?? 0) + 1);
		}
		return totals;
	});
	const filters = $derived(showCategories && counts.size > 1);
	const active = $derived(filters && counts.has(filter) ? filter : '');
	const visible = $derived(active ? markers.filter(m => m.category === active) : markers);

	// Pass Leaflet a DOM node. Place names and notes are text, even if they contain markup.
	function popup(place: MapMarker) {
		const box = document.createElement('div');
		const { address, hours, rating, phone, website } = place.metadata ?? {};
		function add(tag: string, text: string, href?: string) {
			const row = document.createElement(tag);
			row.textContent = text;
			if (href) row.setAttribute('href', href);
			box.append(row);
		}
		if (place.imageUrl && /^(https?:\/\/|\/(?!\/))/i.test(place.imageUrl)) {
			const photo = document.createElement('img');
			photo.src = place.imageUrl;
			photo.alt = '';
			box.append(photo);
		}
		add('strong', place.title);
		if (place.description) add('p', place.description);
		if (address) add('div', address);
		if (hours) add('div', hours);
		if (rating !== undefined) add('div', 'Rating: ' + rating + '/5');
		if (phone) add('a', phone, 'tel:' + phone);
		if (website && /^https?:\/\//i.test(website.trim())) add('a', 'Visit website', website.trim());
		if (place.category) add('small', place.category);
		return box;
	}

	const attach: MapReady = (map, L) => {
		const layer = L.layerGroup().addTo(map);
		const choose = ({ latlng }: LeafletMouseEvent) => {
			if (editable) openForm(latlng);
		};
		map.on('click', choose);

		// Keep the view still while editing. Fit when first shown or choosing another category.
		let previous: string | undefined;
		$effect(() => {
			layer.clearLayers();
			for (const place of visible) {
				const pin = L.marker(place.position, {
					title: place.title, alt: place.title, draggable: editable
				}).addTo(layer);
				if (!editable) pin.bindPopup(popup(place), { maxWidth: 200, maxHeight: 220 });
				pin.on('click', () => {
					onMarkerClick?.(place);
					if (editable) openForm(place.position, place);
				});
				if (editable) {
					pin.on('dragend', () => move(place.id, pin.getLatLng()));
					pin.getElement()?.addEventListener('keydown', event => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							pin.fire('click');
						}
					});
				}
			}
			if (visible.length && (!editable || previous !== active)) {
				const bounds = L.latLngBounds(visible.map(m => m.position));
				map.fitBounds(bounds, {
					padding: [50, 50], maxZoom: 15,
					animate: !matchMedia('(prefers-reduced-motion: reduce)').matches
				});
			}
			previous = active;
		});

		return () => {
			map.off('click', choose);
			layer.clearLayers();
			layer.remove();
		};
	};

	let dialog = $state<HTMLDialogElement>();
	let editing = $state<number>();
	let title = $state('');
	let description = $state('');
	let category = $state('');
	let position: LatLng;
	let reposition = $state(false);
	let addButton = $state<HTMLButtonElement>();
	let choices = $state<HTMLSelectElement>();

	function openForm({ lat, lng }: LatLng, place?: MapMarker) {
		reposition = false;
		position = { lat, lng };
		editing = place?.id;
		title = place?.title ?? '';
		description = place?.description ?? '';
		category = place?.category ?? active;
		dialog?.showModal();
	}

	function move(id: number, { lat, lng }: LatLng) {
		markers = markers.map(m => m.id === id ? { ...m, position: { lat, lng } } : m);
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) return;
		const fields = { title: title.trim(), description: description.trim(), category: category.trim() };
		if (editing === undefined) {
			const id = markers.reduce((max, m) => Math.max(max, m.id), 0) + 1;
			markers = [...markers, { id, position, ...fields }];
		} else {
			const target = reposition ? centre() : undefined;
			markers = markers.map(m => m.id === editing
				? { ...m, ...fields, position: target ? { lat: target.lat, lng: target.lng } : m.position }
				: m);
		}
		if (fields.category !== active) filter = '';
		dialog?.close();
	}

	// Arrow keys start a short pan. Freeze it before sampling the cross.
	function centre() {
		return basic?.getMap()?.stop().getCenter();
	}

	function useCentre() {
		const point = centre();
		if (!point) return;
		openForm(point);
	}

	// A rendered pin may have been replaced while the dialog was open.
	function returnFocus() {
		if (document.activeElement === document.body) addButton?.focus();
	}
</script>

<div class="map-markers-container">
	{#if filters}
		<div class="controls" role="group" aria-label="Filter markers by category">
			<button type="button" aria-pressed={!active} onclick={() => filter = ''}>All ({markers.length})</button>
			{#each [...counts.keys()].sort() as name (name)}
				<button type="button" aria-pressed={active === name} onclick={() => filter = name}>
					{name[0].toUpperCase() + name.slice(1)} ({counts.get(name)})
				</button>
			{/each}
		</div>
	{/if}
	<p role="status">Showing {visible.length} of {markers.length} locations</p>
	<div class="surface">
		<MapBasic bind:this={basic} {center} {zoom} {height} onReady={attach} />
		{#if editable}<span aria-hidden="true">+</span>{/if}
	</div>
	{#if editable}
		<div class="controls">
			<button bind:this={addButton} type="button" onclick={useCentre} disabled={!basic?.getMap()}>Add at centre</button>
			{#if visible.length}
				<select aria-label="Choose a pin" bind:this={choices}>
					{#each visible as place (place.id)}<option value={place.id}>{place.title}</option>{/each}
				</select>
				<button type="button" onclick={() => {
					const place = visible[choices?.selectedIndex ?? 0];
					if (place) openForm(place.position, place);
				}}>Edit pin</button>
			{/if}
		</div>
		<dialog bind:this={dialog} aria-label="Pin details" onclose={returnFocus}>
			<form onsubmit={save}>
				<label>Name <input required bind:value={title} /></label>
				<label>Notes <textarea bind:value={description}></textarea></label>
				<label>Category <input bind:value={category} /></label>
				{#if editing !== undefined}
					<label><input type="checkbox" bind:checked={reposition} /> Move to map centre</label>
				{/if}
				<div class="controls">
					<button type="submit" disabled={!title.trim()}>Save</button>
					<button type="button" onclick={() => dialog?.close()}>Cancel</button>
					{#if editing !== undefined}
						<button type="button" onclick={() => {
							markers = markers.filter(m => m.id !== editing);
							dialog?.close();
						}}>Delete pin</button>
					{/if}
				</div>
			</form>
		</dialog>
	{/if}
</div>

<style>
	.map-markers-container {
		color-scheme: light dark;
		--surface-pin: light-dark(#fff, #182331);
		--edge: light-dark(#687381, #98a6bc);
		background: var(--surface-pin);
		color: light-dark(#17202a, #f6faff);
		overflow-wrap: anywhere;
	}
	:global([data-theme='light']) .map-markers-container { color-scheme: light; }
	:global([data-theme='dark']) .map-markers-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .map-markers-container { color-scheme: light; }
	.surface { position: relative; }
	.surface span {
		position: absolute;
		inset: 50% auto auto 50%;
		transform: translate(-50%, -50%);
		font: bold 24px/1 system-ui;
		color: #182331;
		text-shadow: 0 0 2px white, 0 0 4px white;
		pointer-events: none;
	}
	.surface :global(.leaflet-popup-content img) { width: 100%; max-height: 100px; object-fit: cover; }
	.surface :global(.leaflet-popup-content a) { display: block; }
	p { margin: 0; padding: .5rem; }
	.controls { display: flex; flex-wrap: wrap; gap: .5rem; padding: .5rem; }
	input, textarea, button, select {
		font: inherit;
		border: 1px solid var(--edge);
		border-radius: .5rem;
		min-height: 44px;
		padding: .5rem;
		max-width: 100%;
		box-sizing: border-box;
		color: inherit;
		background: var(--surface-pin);
	}
	button, select { cursor: pointer; }
	button[aria-pressed='true'], button[type='submit'] { background: #174fb8; color: #fff; }
	button:disabled { opacity: .6; cursor: default; }
	dialog {
		background: var(--surface-pin);
		color: inherit;
		border: 1px solid var(--edge);
		border-radius: .75rem;
		margin: auto;
		padding: 1rem;
		width: min(22rem, 90vw);
		box-sizing: border-box;
	}
	dialog::backdrop { background: #07162c88; }
	dialog .controls { padding: 0; }
	input[type="checkbox"] { vertical-align: middle; margin: 0; }
	input:not([type="checkbox"]), textarea { width: 100%; display: block; margin-bottom: .75rem; }
</style>
