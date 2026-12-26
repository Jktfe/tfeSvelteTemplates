# GeoMap

## What Does It Do? (Plain English)

Use regions to compare areas, bubbles to compare amounts at particular places, or spikes when circles would overlap. The list gives the exact numbers, including places too small to tap.

## Dependencies

Copy `GeoMap.svelte`. Install `d3-geo` and, for TypeScript, `@types/d3-geo` and `@types/geojson`. The map draws its own SVG. It needs no tile server or location permission.

## Show your own country

1. Get a GeoJSON FeatureCollection of the areas you want to compare. Choose simplified polygons in WGS84 longitude and latitude, and check the licence. Some downloads need converting from a shapefile to GeoJSON.
   - [ONS Open Geography Portal](https://geoportal.statistics.gov.uk/) for UK areas
   - [Census Bureau](https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html) for US states and counties
   - [Eurostat GISCO](https://gisco-services.ec.europa.eu/distribution/v2/nuts/) for European regions
   - [Natural Earth](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/) for countries
   - [geoBoundaries](https://www.geoboundaries.org/countryDownloads) for administrative areas in other countries
2. Look at the first feature’s properties. Find the code that identifies the area and the name you want people to read.
3. Use those codes as IDs in your own figures. Keep leading zeros in codes such as `"01"`. With your boundaries in `data.districts`, an example looks like this.

```svelte
<GeoMap
  geojson={data.districts}
  idField="district_code"
  nameField="district_name"
  label="Library visits this week"
  data={[{ id: '01', value: 82 }, { id: '02', value: 0 }]}
/>
```

By default the map looks for `properties.id` (then `feature.id`) and `properties.name`. Give every place a unique ID. The browser console warns about duplicate or unmatched codes and missing boundaries. If an area is grey, check the code first. The map ignores numbers with no matching area when choosing the scale.

## Show points

Use the same rows for bubbles and spikes. You can leave out the boundaries for a plot of points alone.

```svelte
<GeoMap
  mode="bubbles"
  label="Apologies per hour"
  data={[
    { id: 'bfs', name: 'Belfast', long: -5.93, lat: 54.6, value: 18 },
    { id: 'edi', name: 'Edinburgh', long: -3.19, lat: 55.95, value: 21 }
  ]}
  onSelect={(place) => selected = place.name}
/>
```

Declare a string such as `let selected = $state<string | undefined>()` if you use that callback. Leave it out if the built-in selection is enough. The callback runs when someone chooses a shape or presses a button. Hovering and focusing only preview a place.

## Reading the numbers

| View | What grows | Zero | No data |
| --- | --- | --- | --- |
| `regions` (default) | Darker blue means more | Palest blue | Grey |
| `bubbles` | Circle area | Hollow circle | Cross |
| `spikes` | Triangle height | Hollow circle | Cross |

Use non-negative counts. Missing and non-finite values read as “No data”. Negative values keep their number in the list and readout but share the grey or crossed mark. A point with missing or invalid coordinates stays in the list. Give `label` the unit of measurement. All scales run from zero to the largest available value. Doubling the number doubles the circle’s area, so the radius grows by the square root of the ratio.

Tab through the list and press Enter or Space to select. Touch users can press either the shape or its row. A second set of keyboard stops on the drawing would repeat the same choices, so screen readers get the list once. There are no animations.

## Props Reference

Import the types with `import type { Place, GeoMapProps } from './GeoMap.svelte'`. Use `Place[]` for your data.

| Prop | Default | What to pass |
| --- | --- | --- |
| `data` | Required | A list of places with a unique `id` and a `value`. Include `name`, `long` and `lat` for points. |
| `geojson` | None | A FeatureCollection. Required for shaded regions, optional behind points. |
| `mode` | `regions` | Choose `regions`, `bubbles` or `spikes`. |
| `idField` | `id` | The feature property containing the area code. |
| `nameField` | `name` | The feature property containing the place name. |
| `label` | `Map` | An accessible name, including the units. |
| `format` | British number grouping | A function such as `(n) => n + '%'` for the list, readout and scale. |
| `onSelect` | None | A function that receives the chosen place. |

## How It Works (Pseudo-Code)

```text
Match each region to its number, or use the point rows directly.
Fit the outlines and points inside the drawing.
Find the largest number among the rows.
Draw each shape and give it a matching button.
```

## State Flow Diagram

```text
Focus or hover → preview a place → leave to return to the chosen place
Tap or press → remember the ID → update the outline and button → call onSelect
```

## Edge Cases

D3 fits a Mercator projection to the shapes and points together. The map leaves room above the points for spike tips. An isolated point goes in the middle. Most GeoJSON tools wind outer rings the opposite way to D3. GeoMap reverses those rings and their holes on a copy. Use ordinary local or country outlines smaller than a hemisphere. Mercator cannot plot the poles.

## Coming from the old version

| Before | Now |
| --- | --- |
| GeoChoropleth with `regionId` | GeoMap with `id`. Set the two field names for your boundary file. |
| GeoBubbleMap or GeoSpikeMap | Set `mode` to `bubbles` or `spikes`. Keep `long` and `lat`. |
| `onBubbleClick`, `onRegionClick`, `onSpikeClick` | `onSelect` receives the selected place. |
| Hover callbacks, floating tooltips, custom palettes and size settings | A fixed readout and list. Change the drawing or scoped styles for custom sizes and colours. |
| LayerChart and D3 scale packages | Only `d3-geo` at runtime. Remove old dependencies if nothing else uses them. |

## Boundary credits

The demo uses December 2022 boundaries saved in `src/routes/geo/boundaries`. Keep these two lines beneath the map if you reuse those files. For other shapes, check the supplier’s terms.

Source: Office for National Statistics licensed under the [Open Government Licence v.3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

Contains OS data © Crown copyright and database right 2022.


## File Structure

- `GeoMap.svelte` contains the complete component.
- `src/routes/geo/+page.svelte` supplies fictional figures and switches views.
- `src/routes/geo/+page.server.ts` reads the two local boundary files. You only need a loader if your app gets its shapes on the server.
