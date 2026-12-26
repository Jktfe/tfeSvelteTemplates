# Maps — Technical Logic Explainer

## What Does It Do? (Plain English)

The free map pictures are fine for trying this out or for a small site. For a busy one, pay a supplier. Keep the [tile policy](https://operations.osmfoundation.org/policies/tiles/) in mind.

A map that shows places, and, when you ask, lets visitors curate them. `MapMarkers` pins a list of places, filters them by category and opens each one's details. Set `editable` and visitors can also add a pin, drag it, rename it or delete it. The marker list is bindable, so the parent always sees an up-to-date array: useful for "save my favourite places", route planning, or any screen where people curate a small set of locations.

Maps and Location are two tabs of one section. This page covers the maps; the **Location** tab covers finding where somebody is and the way from A to B.

Think of it as a digital corkboard pinned to a paper map: you place a thumbtack with a single tap, scribble a label on it, and slide it around with your finger. The map underneath is OpenStreetMap tiles served via Leaflet — battle-tested map plumbing the component delegates to rather than reimplementing.

The maps are a three-piece family that shares the same Leaflet setup (MapBasic), so this explainer covers all of them:

| Component | Reach for it when… |
|-----------|--------------------|
| `MapBasic` | You just need a pannable, zoomable map with a programmatic `panTo` / `setView` API. |
| `MapMarkers` | Show places and filter them by category. Add `editable` and visitors can drop, drag, rename and delete their own pins, with the list bound back to the parent. |
| `MapSearch` | Users should type an address or place name and jump to it. |

## How It Works (Pseudo-Code)

```
module (shared by every instance):
  loadLeaflet() = memoised import('leaflet')   // one import per page, SSR-safe

MapMarkers state:
  markers   = []        // bindable, parent-controlled
  filter    = ''        // the chosen category, or '' for all
  visible   = filter ? markers in that category : markers
  editable  = false     // the choice: show places, or let visitors change them

mount (MapBasic builds the map, then calls our onReady(map, L)):
  1. layer = L.layerGroup().addTo(map)
  2. if editable: on map 'click' -> open the pin form at that spot
  3. $effect: whenever `visible` changes
       layer.clearLayers()
       for each place: add an L.marker (draggable only when editable)
         not editable: bindPopup(popup(place))      // built from text nodes, never HTML
         editable: Enter or click opens the form for that pin
                   'dragend' -> markers = markers.map(move that one)
       fit the map to the pins (only on first show, or when the filter changes,
       so the view stays still while somebody is editing)
  4. return a cleanup that removes the listener and the layer

adding and editing (editable only):
  "Add at centre" button  -> open the form at the map's centre (keyboard friendly)
  save: title is required
        new pin  -> id = highest id + 1, markers = [...markers, newPin]
        old pin  -> markers = markers.map(replace it); "Move to map centre" optional
  delete: markers = markers.filter(not this one)
  the form is a native <dialog>: Escape closes it and focus goes back to the button

programmatic moves (MapBasic.panTo/setView, MapMarkers fit, MapSearch select):
  animate = !matchMedia('(prefers-reduced-motion: reduce)').matches   // read at call time
  map.setView / panTo / fitBounds(..., { animate })
```

## The Core Concept: Tile Pyramids and Web Mercator

Every web map you have ever scrolled is a pyramid of pre-rendered image tiles, each 256×256 pixels, organised by zoom level. At zoom 0 the entire world fits in one tile; at zoom 1 there are 4 tiles; at zoom z there are 4ⁿ tiles. Leaflet's job is to figure out which tiles are visible in the current viewport, fetch them from a server, and stitch them edge-to-edge.

The projection that makes those tiles align is **Web Mercator** (EPSG:3857). It is a cylindrical projection that wraps the globe around a cylinder tangent to the equator, then unrolls it flat. The maths:

```
x = R · (longitude in radians)
y = R · ln( tan(π/4 + latitude/2) )
```

This is the same transform Google, OpenStreetMap, and Leaflet all use, which is why their tiles are interchangeable. The pleasant side-effect is that loxodromes (constant-bearing lines) are straight on the map — useful for navigation, the original purpose of the projection. The painful side-effect is that Greenland looks bigger than Africa. For most UI work, the trade-off is worth it: pinching to zoom feels natural because the projection is conformal (angle-preserving locally).

The component never touches projection maths directly — Leaflet handles it — but understanding why a marker appears where it does requires knowing that `[lat, lng]` are converted through this transform before becoming pixel coordinates. That is also why marker positions are stored as `LatLng` (geographic) rather than `{x, y}` (screen): geographic coordinates are stable across zoom levels, screen coordinates are not.

## Performance: Layer Groups and Marker Volume

Leaflet's `L.LayerGroup` is the secret to keeping a map with hundreds of markers responsive. Instead of attaching every marker directly to the map (which forces a redraw of the whole layer stack on each addition), the component groups them into a single layer that Leaflet can show/hide, clear, or remove as one operation:

```
markerLayer = L.layerGroup().addTo(map);
markerLayer.addLayer(newMarker);    // O(1) attach
markerLayer.clearLayers();          // O(1) remove all — used whenever the visible list changes
```

For datasets larger than a few hundred markers, swap the LayerGroup for `Leaflet.markercluster`, which automatically clusters nearby markers into a single bubble showing the count, then expands them as the user zooms in. The component does not bundle markercluster — it would defeat the "minimal dependency" promise — but the LayerGroup pattern is the natural extension point.

Tile loading itself is handled by the browser: Leaflet sets `<img>` `src` attributes and lets HTTP/2 multiplex the requests. There is no manual viewport culling, no prefetch logic, no service worker. On a slow network, tiles load progressively from low-resolution placeholders to the full-resolution tile (Leaflet's default behaviour).

The dynamic `await import('leaflet')` keeps Leaflet's ~150 KB gzip out of the initial bundle for any route that does not actually use a map. SSR builds never touch the module, because the import lives inside `$effect` which only runs after `typeof window !== 'undefined'`.

## Copying a map

Install `leaflet` and its types (`@types/leaflet`). For a plain map copy **MapBasic.svelte**. For search or pins put **MapSearch.svelte** or **MapMarkers.svelte** beside it. These maps share one Leaflet import and stylesheet. Each has its own controls, pins and view.

To add a layer, pass a function to `onReady`. It receives the map and Leaflet. Return a function that removes any pins, listeners or controls you added. It runs before replacing the callback, rebuilding the map or leaving the page.

```svelte
<script lang="ts">
  import MapBasic, { type MapReady } from './MapBasic.svelte';

  const addPin: MapReady = (map, L) => {
    const pin = L.marker([51.5, -0.12]).addTo(map);
    return () => { pin.remove(); };
  };
</script>

<MapBasic onReady={addPin} />
```

## Choosing places with MapMarkers

Copy **MapBasic.svelte** and **MapMarkers.svelte**. Give each place a unique numeric ID. Without `editable`, clicking a pin opens its details. Turn editing on to add, drag, rename and remove pins. Bind the array if you want to keep changes after the map closes.

```svelte
<script lang="ts">
  import MapMarkers, { type MapMarker } from '#lib/components/MapMarkers.svelte';

  let picnic = $state<MapMarker[]>([
    { id: 1, title: 'The rug', position: { lat: 51.506, lng: -0.159 } },
    { id: 2, title: 'The sandwiches', position: { lat: 51.504, lng: -0.165 } }
  ]);
</script>

<MapMarkers bind:markers={picnic} editable height={360} />
```

- Click a spot, or focus the map, use the arrow keys and press **Add at centre**. Enter a name and save. Escape discards a draft.
- Click a pin or choose its name and press **Edit pin**. Drag it to move it. With the keyboard, pan first and tick **Move to map centre** before saving.
- Filters appear with two or more categories. New pins inherit the current filter. This example only changes the array in memory.

## Choosing a Search Service for MapSearch

`MapSearch` draws the box, the list and the map. You choose who finds the places, by giving it a `search` function:

```svelte
<script lang="ts">
  import MapSearch from '#lib/components/MapSearch.svelte';

  async function search(words: string) {
    const reply = await fetch(`/api/places?${new URLSearchParams({ words })}`);
    if (!reply.ok) throw new Error('The search failed.');
    return reply.json(); // [{ displayName: 'Leeds, England', position: { lat: 53.8, lng: -1.55 } }]
  }
</script>

<p>Search for public places only. Your search goes to OpenStreetMap’s Nominatim service.</p>
<MapSearch {search} />
```

It only runs when someone presses Enter, never as they type. `/api/places` is a page on your own server, so any secret key stays there and never reaches the browser.

### Using OpenStreetMap's free service

It's called Nominatim. It suits small sites, and it has [rules](https://operations.osmfoundation.org/policies/nominatim/). Read them before you publish. The main ones:

- **No searching as someone types.**
- **At most one search a second, across your whole site**, not for each visitor.
- **Say who you are** with an app name and contact URL.
- **Keep private information out of searches.** Never send home addresses, customer records or other confidential details to the public service.
- **Be ready to switch services** if they ask, without publishing your site again.
- **Keep OpenStreetMap's credit visible.** It's already in the corner of the map.

This server file queues searches one second apart and remembers the answers. Save it as `src/routes/api/places/+server.ts`:

```ts
import { error, json } from '@sveltejs/kit';
import * as env from '$app/env/private'; // SvelteKit 2: import { env } from '$env/dynamic/private';

const remembered = new Map<string, unknown>();
let lastInLine: Promise<unknown> = Promise.resolve();
let waiting = 0;

export async function GET({ url }: { url: URL }) {
  const appName = env.PLACES_SITE_NAME?.trim();
  if (!appName || !env.PLACES_URL) error(503, 'Place search is not configured.');
  const words = (url.searchParams.get('words') ?? '').trim().toLowerCase();
  if (!words || words.length > 200) error(400, 'Please type a place.');
  if (remembered.has(words)) return json(remembered.get(words));
  if (waiting >= 5) error(503, 'Too many searches. Please try again soon.');

  // Join the line. The next search starts a second after this one ends.
  waiting++;
  const mine = lastInLine.then(() => ask(words, appName));
  lastInLine = mine
    .catch(() => {})
    .then(() => new Promise((done) => setTimeout(done, 1000)))
    .then(() => waiting--);

  try {
    return json(await mine);
  } catch {
    error(502, 'The search failed.');
  }
}

async function ask(words: string, appName: string) {
  // Someone ahead in the line may have asked for the same place.
  if (remembered.has(words)) return remembered.get(words);

  const question = new URLSearchParams({ q: words, format: 'json', limit: '5' });
  const reply = await fetch(`${env.PLACES_URL}?${question}`, {
    headers: { 'User-Agent': appName }
  });
  if (!reply.ok) throw new Error(`The search service answered ${reply.status}.`);

  type Found = { display_name: string; lat: string; lon: string; boundingbox: string[]; type: string };
  const places = (await reply.json()).map((place: Found) => ({
    displayName: place.display_name,
    position: { lat: Number(place.lat), lng: Number(place.lon) },
    boundingBox: place.boundingbox.map(Number),
    type: place.type
  }));

  if (remembered.size >= 1000) remembered.clear();
  remembered.set(words, places);
  return places;
}
```

Tell SvelteKit about its two settings in `src/env.ts`. (SvelteKit 2 doesn't need this file.)

```js
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  PLACES_URL: {},
  PLACES_SITE_NAME: {}
});
```

Then give them values, in `.env` on your computer and in your host's settings:

```
PLACES_URL=https://nominatim.openstreetmap.org/search
PLACES_SITE_NAME="your-site-name (https://your-site.example)"
```

**This line only works on a single server.** Hosts such as Vercel may run several copies of your site, and each would keep its own line. There, or on a busy site, use a paid service or keep the line somewhere shared, such as a database.

## Accessibility Deep-Dive

Maps are notoriously hard to make accessible — they are inherently visual, spatial, and pointer-driven — but the component does what it can:

- **`role="application"`** on the map element tells screen readers to pass keystrokes through rather than treating the map as a document. Leaflet then handles arrow-key panning and `+`/`-` zooming natively.
- **The pin form is a native `<dialog>`.** Tab moves through name, notes, category, save, cancel and delete; Escape closes it and focus returns to the button that opened it. **Add at centre** and **Edit pin** let keyboard users do everything a mouse can.
- **`aria-pressed`** on each category button shows which filter is on, and a `role="status"` line says how many places are showing.
- MapSearch and MapMarkers write place text as text, never as markup. MapMarkers only links to HTTP or HTTPS websites. Use a site-relative path beginning with / or an HTTP(S) URL for a photo.
- **Reduced motion is honoured twice.** Leaflet's zoom/fade animations are switched off at construction, *and* every programmatic move (`panTo`, `setView`, `fitBounds`) passes `{ animate: false }` when the preference is set — Leaflet's pan glide ignores `zoomAnimation`, so the second guard matters. The preference is read at call time, so flipping the OS setting mid-session takes effect on the next move.
- **`MapSearch` is an ordinary form.** Type, press Enter, and choose from a list of buttons. Down and Up move through the places, Escape closes them, and the number found is read out.

What the component cannot do is describe map content semantically — there is no list of "things on this map" exposed to screen readers. For applications where that matters, render an off-screen `<ul>` of marker titles in parallel; the GlobePresence component does exactly this with `.sr-only`.

## State Flow Diagram

```
                     ┌─────────────────────┐
                     │   SHOWING           │  editable=false
                     │   click pin = popup │  filter pills change `visible`
                     └──────────┬──────────┘
                                │ editable=true
                                ▼
                     ┌─────────────────────┐
                     │   EDITABLE          │  map click, "Add at centre"
                     │   pins draggable    │  or "Edit pin" opens the form
                     └──────────┬──────────┘
                                │ open form
                                ▼
                     ┌─────────────────────┐
                     │   FORM OPEN         │  native <dialog>, focus inside
                     │   name required     │  Escape or Cancel closes it
                     └──────┬───────┬──────┘
              save click    │       │   delete click
                            ▼       ▼
                     ┌─────────────────────┐
                     │   LIST UPDATED      │  markers = [...new array]
                     │   pins redrawn      │  bound parent sees it
                     └─────────────────────┘
```

## Coming from the old version

Remove the `showAttribution` prop, even on a minimap. The [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/) requires the credit to stay visible at every size.

MapSearch and MapMarkers now import MapBasic from the same folder. MapSearch keeps its search function and result format. Remove `enableClustering` from MapMarkers. It never grouped pins. MapMarkers stays read-only unless you add `editable`.

MapBasic defaults to OpenStreetMap. To switch suppliers, pass one `tiles` setting with the tile URL and every credit your supplier requires. Replace these example addresses with the real ones. For all maps built on MapBasic, you can instead replace the default object in that file.

```svelte
<MapBasic tiles={{
  url: 'https://tiles.example/{z}/{x}/{y}.png',
  credits: [{ label: '© City Survey', href: 'https://city.example/terms' }]
}} />
```

## Props Reference

Each component's props are listed below.

### MapBasic

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `center` | `LatLng` | central London | Map centre. Changing it later re-centres the map. |
| `zoom` | `number` | `13` | Zoom level (1–18). |
| `height` | `number` | `400` | Container height in pixels. |
| `enableScrollZoom` | `boolean` | `true` | Allow mouse-wheel zoom. Turn off for maps embedded in long pages. |
| `showZoomControl` | `boolean` | `true` | Render Leaflet's +/− buttons. |
| `tiles` | `MapTiles` | OpenStreetMap | Tile URL and one or more linked credits. |
| `onReady` | `MapReady` | unset | Add a layer and optionally return its cleanup function. |

Exposes `getMap()`, `getView()`, `panTo(position, zoom?)` and `setView(position, zoom)` via `bind:this`.

### MapMarkers

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `markers` | `MapMarker[]` | `[]` | Bindable places. Popups show the title, description, image and metadata. |
| `editable` | `boolean` | `false` | Click to add, drag to move, or open the pin form. |
| `center` / `zoom` | `LatLng` / `number` | auto | Initial view; computed from marker spread when omitted. |
| `height` | `number` | `500` | Container height in pixels. |
| `showCategories` | `boolean` | `true` | Show the category filter pills (only when 2+ categories exist). |
| `onMarkerClick` | `(m: MapMarker) => void` | `undefined` | Fires when a marker is clicked. |

### MapSearch

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `search` | `(words, limit) => Promise<GeoSearchResult[]>` | required | Finds the places. |
| `center` / `zoom` | `LatLng` / `number` | London / `13` | Initial view. |
| `height` | `number` | `400` | Container height in pixels. |
| `placeholder` | `string` | `'Search for a location...'` | Input placeholder. |
| `maxResults` | `number` | `5` | The most places to list. |
| `onLocationSelect` | `(r: GeoSearchResult) => void` | `undefined` | Fires after the map moves to the chosen result. |

## Theming

MapBasic supplies the map colours for MapSearch and MapMarkers. Each has a light and a dark value, chosen by `data-theme` on the page or the system setting when there is none — zoom buttons, search box and results, filter pills, control bar, popups (including Leaflet's own popup wrapper, tip, and close button), attribution strip, and the canvas shown behind not-yet-loaded tiles.

| Property | Light | Dark | Used by |
| --- | --- | --- | --- |
| `--map-canvas` | `#f0f0f0` | `#111827` | Container and tile-gap background |
| `--map-surface` | `#ffffff` | `#1f2937` | Zoom buttons, search box, results, popups |
| `--map-surface-hover` | `#f5f5f5` | `#374151` | Hover rows and buttons |
| `--map-panel-bg` | `rgba(255,255,255,0.95)` | `rgba(31,41,55,0.95)` | Filter bar, control bar, marker count |
| `--map-fg` / `--map-fg-muted` / `--map-fg-subtle` | `#333` / `#666` / `#888`–`#999` | `#f3f4f6` / `#9ca3af` / `#9ca3af` | Text tiers |
| `--map-border` / `--map-divider` | `#ddd` / `#eee` | `#4b5563` / `#374151` | Popup inputs, list dividers |
| `--map-link` | `#146ef5` | `#60a5fa` | Popup links, result icons, category chips |
| `--map-attribution-bg` / `--map-attribution-fg` | translucent white / `#333` | translucent navy / `#d1d5db` | Leaflet attribution |

The OpenStreetMap tiles themselves are content and are not recoloured.

```css
/* Pin every map on the page to your brand colour */
body .map-markers-container.map-markers-container {
  --map-link: #7c3aed;
}
```

## Edge Cases

| Situation | Behaviour |
|-----------|-----------|
| SSR render | The `$effect` short-circuits when `mapContainer` is undefined — Leaflet never loads on the server. The container is rendered as an empty `<div>`. |
| `prefers-reduced-motion: reduce` | Leaflet's zoom/fade animations are disabled at construction, and every programmatic move passes `animate: false`. |
| Component unmounts before Leaflet finishes loading | The mount effect sees `cancelled` after the import resolves and returns without building a map, so nothing is left orphaned in the DOM. |
| `MapSearch` finds nothing, or the search fails | It says so under the search box. After a failure, press Enter to try again. |
| `MapSearch` gets a new search, Escape or an empty box while still waiting | The late answer is ignored. |
| `MapSearch` on a very short map | The list of places scrolls inside the map instead of being cut off. |
| User drags a pin into the sea | Position is stored as given. There is no land or water check; add one in the parent if you need it. |
| Saving a pin without a name | The Save button stays off until there is a name. |
| Parent changes `markers` | The pins are redrawn from the array whenever it changes, so a bound or replaced list always shows. |
| Two maps on the same page | Each keeps its own layer and form, so they never touch each other's pins. |
| Hundreds of markers | LayerGroup keeps render time linear, but redraws get slower past ~500 markers — switch to `leaflet.markercluster` for those scales. |
| Offline / tile server unreachable | OSM tiles fail to load and show as grey squares; the map remains interactive (pan, zoom, marker placement still work). |

## Dependencies

- **leaflet** (~150 KB gzip) — Industry-standard open-source map library. Building map plumbing natively (tile pyramid, projection, layer compositor, marker hit-testing) would take 100+ hours and still not match Leaflet's mobile gesture handling. Justified external dependency.
- **@types/leaflet** — TypeScript definitions, dev-only.
- **OpenStreetMap tile servers** — Free public tiles. For production traffic use a proper tile provider (Mapbox, Stadia, MapTiler) — OSM's usage policy is intended for development and small-traffic hobbyist sites.
- **Leaflet's styles** — each map component imports them for you, so there is nothing to add to `app.html`.
- Nothing else to copy for `MapMarkers` besides MapBasic — `MapMarkersProps`, `MapMarker`, `LatLng` and `MapMarkerMetadata` are declared at the top of the component.
- **A search service** (`MapSearch` only) — your choice. See "Choosing a Search Service for MapSearch" above.

## File Structure

```
src/lib/components/MapBasic.svelte        # standalone map and shared Leaflet setup
src/lib/components/MapMarkers.svelte      # places, filters and optional editing (editable)
src/lib/components/MapSearch.svelte       # map with a search box
src/lib/components/Maps.md                # this file (rendered inside ComponentPageShell)
src/lib/components/Map{Basic,Markers,Search}.test.ts   # behaviour tests (Leaflet mocked)
src/lib/testing/leafletMock.ts            # lightweight Leaflet test double used by the tests
src/routes/maps/+page.svelte              # demo page
src/lib/types.ts                          # MapMarkersProps, MapSearchProps, MapRoutingProps (the other variants)
src/lib/constants.ts                      # FALLBACK_MARKERS (the demo page's sample)
src/lib/mapUtils.ts                       # calculateMapBounds — fit-to-markers helper
database/schema_maps.sql                  # map_markers schema (optional Neon table)
```
