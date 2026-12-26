import type { PageServerLoad } from './$types';
import regions from './boundaries/regions.geojson?raw';
import countries from './boundaries/countries.geojson?raw';

// Parse the two public snapshots once. Sources and licence are in boundaries/README.md.
const geojson: GeoJSON.FeatureCollection = JSON.parse(regions);
const countriesGeojson: GeoJSON.FeatureCollection = JSON.parse(countries);

export const load = (() => ({ geojson, countriesGeojson })) satisfies PageServerLoad;
