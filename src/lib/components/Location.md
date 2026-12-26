# MapLocateMe and MapRouting

## What Does It Do? (Plain English)

The free map pictures are fine for trying this out or for a small site. For a busy one, pay a supplier.

Pick a place to meet without sharing your own position. Drag the map or use the arrow keys until the cross sits on the meeting point. Press **Use map centre**. Your app gets a point through `onPick`, with no request for device location.

For a device reading, press **Find my location**. With `watchPosition`, press **Start tracking** and **Stop tracking** instead. Stopping leaves the last pin on the map. Use `clearLocation()` to remove it too.

Install `leaflet` and `@types/leaflet`. Put MapBasic.svelte beside MapLocateMe.svelte. See the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).

## How It Works (Pseudo-Code)

1. MapBasic loads Leaflet. Its ready callback adds the pin and optional accuracy circle.
2. Wait for a press. Ask for one position or start watching. The browser may ask for permission.
3. The first reading centres the map. Later readings move just the pin so you can look around. Stop and start again to recentre. Each reading goes to `onLocate`. The radius in metres comes from the device.
4. Keep the last pin on failure. Denial stops tracking. A timeout or lost signal leaves the watch running. A stopped request ignores late answers.
5. Clear any watch on leaving the page, changing to single readings or choosing a point by hand.

## Coming from the old version

Copy MapBasic.svelte beside MapLocateMe.svelte or MapRouting.svelte. The buttons sit above or below the map, leaving its credits visible. Use `onPick` for manual choices and `onLocate` for device readings. MapRouting keeps the same props. Its example now sends trips by POST, so update the client and server together. The location marker is a standard pin. A new reading can change the reported accuracy.

## Choosing a Routing Service for MapRouting

`MapRouting` draws the map, the pins and the line. Supply a `route` function. It runs when both pins are present, including on load if you supply both. Changing either pin or the travel mode requests another route. Our demo uses saved directions and makes no routing requests. The following example uses the server below.

```svelte
<script lang="ts">
  import MapRouting, { type Place } from '#lib/components/MapRouting.svelte';

  async function route(from: Place, to: Place, mode: string) {
    const trip = { from: `${from.lat},${from.lng}`, to: `${to.lat},${to.lng}`, mode };
    const reply = await fetch('/api/route', { method: 'POST', body: new URLSearchParams(trip) });
    if (!reply.ok) throw new Error('No route was found.');
    return reply.json();
  }
</script>

<p>Choosing both points sends them and your travel mode to routing.openstreetmap.de.
  The service logs each journey. <a href="https://routing.openstreetmap.de/about.html">Privacy and terms</a></p>
<MapRouting {route} modes={['driving', 'cycling', 'walking']} />
```

**Only offer ways of travelling your service really knows.** Some answer every request with a driving route, so a half-hour walk is shown as seven minutes. An earlier version of this component made that mistake. Before you publish, check that walking takes longer than driving.

### Using the free FOSSGIS routing service

[routing.openstreetmap.de](https://routing.openstreetmap.de/about.html) knows all three. It suits small sites and trying things out. Read its rules before you publish. The main ones:

- **At most one request a second.** The limit covers everyone using the app together. This queue works in one server process only. Multiple workers, replicas or serverless functions need one shared limiter before you go live.
- **Identify your app** with a real site name and contact URL. Avoid bulk requests.
- **Keep OpenStreetMap's credit visible.** MapRouting adds [Fix the map](https://www.openstreetmap.org/fixthemap) beside it.
- **The provider logs journeys.** Explain this before anyone chooses points. POST keeps coordinates out of your page URLs. Avoid recording request bodies or outgoing route URLs in your own logs.

Save this as `src/routes/api/route/+server.ts`:

```ts
import { error, json } from '@sveltejs/kit';
import * as env from '$app/env/private'; // SvelteKit 2: import { env } from '$env/dynamic/private';

const services = { driving: 'routed-car', cycling: 'routed-bike', walking: 'routed-foot' };
let lastInLine: Promise<unknown> = Promise.resolve();
let waiting = 0;

export async function POST({ request }: { request: Request }) {
  const fields = new URLSearchParams(await request.text());
  const from = readPlace(fields.get('from'));
  const to = readPlace(fields.get('to'));
  const mode = fields.get('mode') ?? '';
  const service = Object.hasOwn(services, mode) ? services[mode as keyof typeof services] : undefined;
  if (!env.ROUTES_URL || !env.ROUTES_SITE_NAME) error(503, 'Routing is not configured.');
  if (!from || !to || !service) error(400, 'Please choose two places and a way of travelling.');
  if (waiting >= 5) error(503, 'Too many requests. Please try again soon.');

  // Join the line. The next request starts a second after this one ends.
  waiting++;
  const mine = lastInLine.then(() => ask(`${service}/route/v1/driving/${from};${to}`));
  lastInLine = mine
    .catch(() => {})
    .then(() => new Promise((done) => setTimeout(done, 1000)))
    .then(() => waiting--);

  try {
    return json(await mine);
  } catch {
    error(502, 'No route was found.');
  }
}

/** Turns "51.5,-0.12" into "-0.12,51.5", the order the service wants. */
function readPlace(text: string | null) {
  const [lat, lng] = (text ?? '').split(',').map((part) => parseFloat(part));
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? `${lng},${lat}` : undefined;
}

type Step = { distance: number; name: string; maneuver: { type: string; modifier?: string; exit?: number } };

async function ask(path: string) {
  const reply = await fetch(`${env.ROUTES_URL}/${path}?overview=full&geometries=geojson&steps=true`, {
    headers: { 'User-Agent': env.ROUTES_SITE_NAME ?? '' },
    signal: AbortSignal.timeout(10000)
  });
  if (!reply.ok) throw new Error(`The routing service answered ${reply.status}.`);

  const [best] = (await reply.json()).routes;
  return {
    coordinates: best.geometry.coordinates.map(([lng, lat]: number[]) => ({ lat, lng })),
    distance: best.distance,
    duration: best.duration,
    steps: best.legs[0].steps.map((step: Step) => ({
      instruction: describe(step),
      distance: step.distance
    }))
  };
}

/** Turns the service's codes into words, such as "Turn left onto Strand". */
function describe({ name, maneuver: { type, modifier = 'straight', exit } }: Step) {
  if (type === 'arrive') return "You've arrived";
  if (type === 'depart') return name ? `Set off along ${name}` : 'Set off';
  if (type.startsWith('exit')) return 'Leave the roundabout' + (name && ` onto ${name}`);
  if (exit) return `At the roundabout, take exit ${exit}` + (name && ` onto ${name}`);
  if (modifier === 'uturn') return 'Turn round';
  if (modifier === 'straight') return 'Carry on' + (name && ` along ${name}`);

  const turn = modifier.startsWith('slight') ? modifier.replace('slight', 'Bear') : `Turn ${modifier}`;
  return turn + (name && ` onto ${name}`);
}
```

Tell SvelteKit about its two settings in `src/env.ts`. (SvelteKit 2 doesn't need this file.)

```js
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  ROUTES_URL: {},
  ROUTES_SITE_NAME: {}
});
```

Then give them values, in `.env` on your computer and in your host's settings:

```
ROUTES_URL=https://routing.openstreetmap.de
ROUTES_SITE_NAME="your-site-name (https://your-site.example)"
```

For busy sites, use a paid service or host your own.

## Privacy and permission

Use HTTPS or localhost. Only call `locateMe()` in response to a deliberate action. Let people choose by hand even if they never grant permission. The map supplier receives tile requests for the area in view. Tell people who receives any coordinates you forward, and avoid logging them.

## State Flow Diagram

```text
Map centre → manual pin → onPick
Device request → reading and accuracy → onLocate
Device request → error → onError → stop on denial, keep watching on temporary errors
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `center` | `LatLng` | central London | Initial map centre before location is found. |
| `zoom` | `number` | `13` | Initial zoom level. |
| `height` | `number` | `400` | Map container height in pixels. |
| `locateZoom` | `number` | `16` | Zoom level applied when a location is acquired. |
| `showAccuracyCircle` | `boolean` | `true` | Render the translucent blue confidence circle. |
| `enableHighAccuracy` | `boolean` | `true` | Hint to the browser to prefer GPS. Costs battery on mobile. |
| `timeout` | `number` | `10000` | Milliseconds to wait before firing a TIMEOUT error. |
| `maximumAge` | `number` | `0` | Maximum age (ms) of an acceptable cached position. `0` forces fresh. |
| `watchPosition` | `boolean` | `false` | If true, continuously track position via `watchPosition` API. |
| `buttonPosition` | `'topleft' \| 'topright' \| 'bottomleft' \| 'bottomright'` | `'topright'` | Position of the controls above or below the map. |
| `onPick` | `(point: LatLng) => void` | unset | A point chosen by hand, without a device reading. |
| `onLocate` | `(result: GeolocationResult) => void` | `undefined` | Fires on every successful position read (once for one-shot, repeatedly for watch). |
| `onError` | `(error: GeolocationErrorType, message: string) => void` | `undefined` | Fires on permission denial, timeout, or unavailability. |
| `class` | `string` | `''` | Extra classes for the container. |

The component also exports `locateMe()`, `stopWatching()`, and `clearLocation()` so a parent can drive it imperatively via `bind:this`.

### MapRouting

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `route` | `(from, to, mode) => Promise<RouteResult>` | required | Works out the route. |
| `origin` | `Place` | – | A, where the trip starts. Bindable. Add a `name` to show it instead of numbers. |
| `destination` | `Place` | – | B, where it ends. Bindable. |
| `modes` | `RoutingProfile[]` | `['driving']` | The ways of travelling to offer: `driving`, `cycling`, `walking`. |
| `profile` | `RoutingProfile` | the first mode | The one that's chosen. Bindable. |
| `center` | `Place` | central London | Where the map starts when there's no A or B. |
| `zoom` | `number` | `13` | How close it starts. |
| `height` | `number` | `500` | Height of the map in pixels. |
| `editable` | `boolean` | `true` | Let people place and move A and B. |
| `showInstructions` | `boolean` | `true` | Show the directions, if the route has any. |
| `routeColor` | `string` | `'#146ef5'` | The colour of the line. |
| `onRouteCalculated` | `(route: RouteResult) => void` | – | A route arrived. |
| `onRouteError` | `(message: string) => void` | – | No route could be worked out. |

## Theming

MapBasic handles the map controls in light and dark themes. MapLocateMe uses `--mlm-accuracy-circle` for the device radius.

## Edge Cases

- Denial, a timeout or missing location support still leaves the map usable. A manual point has no accuracy measurement.
- The browser decides when a watch gets a new reading. A request for lower power does not guarantee a larger circle.
- Device readings and manually chosen coordinates are distinct. A manual choice stops tracking.
- A failed route clears the previous line and time.

## Dependencies

The maps share Leaflet and its stylesheet. Device readings use the browser Geolocation API. MapRouting uses the route function you provide.

## File Structure

```
src/lib/components/MapBasic.svelte        # shared Leaflet setup for MapLocateMe
src/lib/components/MapLocateMe.svelte     # locate-me + accuracy circle implementation
src/lib/components/MapRouting.svelte      # the way from A to B
src/lib/components/Location.md            # this file (rendered inside ComponentPageShell)
src/lib/components/MapLocateMe.test.ts    # behaviour tests (Leaflet + Geolocation mocked)
src/lib/components/MapRouting.test.ts     # behaviour tests (Leaflet mocked)
src/lib/testing/leafletMock.ts            # lightweight Leaflet test double
src/routes/maps/location/+page.svelte    # demo page (second tab of the Maps section) (meeting point + device readings + routing)
```
