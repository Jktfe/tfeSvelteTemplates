import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	leafletMock,
	mockReducedMotion,
	resetLeafletMock,
	waitForMap
} from '$lib/testing/leafletMock';
import MapRouting, { type Place, type RouteResult } from './MapRouting.svelte';

vi.mock('leaflet', async () => (await import('$lib/testing/leafletMock')).leafletModule);

const origin: Place = { lat: 51.508, lng: -0.128, name: 'Trafalgar Square' };
const destination: Place = { lat: 51.5138, lng: -0.0984 };
const walk: RouteResult = {
	coordinates: [origin, { lat: 51.511, lng: -0.11 }, destination],
	distance: 2347,
	duration: 1877,
	steps: [
		{ instruction: 'Set off along Strand', distance: 900 },
		{ instruction: "You've arrived", distance: 0 }
	]
};

const button = (name: string) => screen.getByRole('button', { name });
const says = (text: string) =>
	waitFor(() => expect(screen.getByRole('status').textContent).toBe(text));
/** The pins still on the map. */
const pins = () => leafletMock.markers.filter((pin) => !pin.remove.mock.calls.length);

describe('MapRouting', () => {
	const route = vi.fn<(from: Place, to: Place, mode: string) => Promise<RouteResult>>();
	let restoreMotion: (() => void) | undefined;

	beforeAll(async () => {
		await import('leaflet');
	});
	beforeEach(() => {
		resetLeafletMock();
		route.mockReset().mockResolvedValue(walk);
	});
	afterEach(() => {
		restoreMotion?.();
		restoreMotion = undefined;
	});

	it('shows the time, the distance and the directions', async () => {
		const onRouteCalculated = vi.fn();
		render(MapRouting, { route, origin, destination, modes: ['walking'], onRouteCalculated });
		await says('31 min, 2.3 km');
		expect(route).toHaveBeenCalledExactlyOnceWith(origin, destination, 'walking');
		expect(onRouteCalculated).toHaveBeenCalledWith(walk);
		expect(screen.getByText(/Set off along Strand/)).toBeTruthy();
		expect(screen.getByText('Trafalgar Square')).toBeTruthy();
		expect(screen.getByText('51.5138, -0.0984')).toBeTruthy();
		await waitFor(() => expect(leafletMock.polylines).toHaveLength(1));
	});

	it('writes times the way people say them', async () => {
		route.mockResolvedValueOnce({ ...walk, duration: 10, distance: 40 });
		const { rerender } = render(MapRouting, { route, origin, destination });
		await says('1 min, 40 m');
		route.mockResolvedValueOnce({ ...walk, duration: 7170, distance: 9000 });
		await rerender({ origin: { lat: 51.4, lng: 0 } });
		await says('2 hr 0 min, 9.0 km');
	});

	it('places A, then B, where the map is clicked', async () => {
		render(MapRouting, { route });
		const map = await waitForMap();
		expect(screen.getByText(/Click the map to place A/)).toBeTruthy();
		map.fire('click', { latlng: origin });
		await screen.findByText(/Click the map to place B/);
		expect(route).not.toHaveBeenCalled();
		map.fire('click', { latlng: destination });
		await says('31 min, 2.3 km');
		expect(pins()).toHaveLength(2);

		// With both in place, a stray click changes nothing.
		map.fire('click', { latlng: { lat: 1, lng: 1 } });
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(route).toHaveBeenCalledTimes(1);
	});

	it('can move one of them again, by choosing it or dragging it', async () => {
		render(MapRouting, { route, origin, destination });
		const map = await waitForMap();
		await says('31 min, 2.3 km');
		await userEvent.click(button('Move B'));
		expect(button('Move B').getAttribute('aria-pressed')).toBe('true');
		map.fire('click', { latlng: { lat: 51.6, lng: 0 } });
		await waitFor(() => expect(route.mock.lastCall?.[1]).toMatchObject({ lat: 51.6, lng: 0 }));

		const [pinA] = pins();
		pinA.setLatLng([51.4, -0.2]);
		pinA.fire('dragend');
		await waitFor(() => expect(route.mock.lastCall?.[0]).toEqual({ lat: 51.4, lng: -0.2 }));
		expect(screen.queryByText('Trafalgar Square')).toBeNull(); // It isn't there any more.
	});

	it('offers only the ways of travelling it is given', async () => {
		render(MapRouting, { route, origin, destination, modes: ['walking', 'cycling'] });
		await says('31 min, 2.3 km');
		expect(screen.getAllByRole('radio')).toHaveLength(2);
		await userEvent.click(screen.getByRole('radio', { name: 'Cycle' }));
		await waitFor(() => expect(route.mock.lastCall?.[2]).toBe('cycling'));
	});

	it('ignores an answer that arrives after something has changed', async () => {
		let answerWalk: (found: RouteResult) => void = () => {};
		route.mockReturnValueOnce(new Promise((resolve) => (answerWalk = resolve)));
		route.mockResolvedValueOnce({ ...walk, duration: 600 });
		render(MapRouting, { route, origin, destination, modes: ['walking', 'cycling'] });
		await waitForMap();
		await userEvent.click(screen.getByRole('radio', { name: 'Cycle' }));
		await says('10 min, 2.3 km');
		answerWalk(walk);
		await new Promise((resolve) => setTimeout(resolve, 20));
		await says('10 min, 2.3 km');
	});

	it('never leaves an old time or line behind when a route fails', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
		const onRouteError = vi.fn();
		render(MapRouting, { route, origin, destination, modes: ['walking', 'cycling'], onRouteError });
		await says('31 min, 2.3 km');
		await waitFor(() => expect(leafletMock.polylines).toHaveLength(1));
		route.mockRejectedValueOnce(new Error('Offline.'));
		await userEvent.click(screen.getByRole('radio', { name: 'Cycle' }));
		await says('No route was found. Try moving A or B.');
		expect(onRouteError).toHaveBeenCalledWith('Offline.');
		expect(leafletMock.polylines[0].remove).toHaveBeenCalled();
		expect(screen.queryByText('Directions')).toBeNull();
		expect(logged).not.toHaveBeenCalled();
		logged.mockRestore();
	});

	it('swaps and clears', async () => {
		render(MapRouting, { route, origin, destination });
		await waitForMap();
		await says('31 min, 2.3 km');
		await userEvent.click(button('Swap A and B'));
		await waitFor(() => expect(route.mock.lastCall?.slice(0, 2)).toEqual([destination, origin]));
		await userEvent.click(button('Clear'));
		await says('');
		expect(pins()).toHaveLength(0);
		expect(screen.getAllByText('Not chosen yet')).toHaveLength(2);
	});

	it('can only be looked at when editable is off', async () => {
		render(MapRouting, { route, origin, destination, editable: false });
		const map = await waitForMap();
		await says('31 min, 2.3 km');
		await waitFor(() => expect(pins()).toHaveLength(2));
		expect(screen.queryAllByRole('button')).toHaveLength(0);
		expect(pins()[0].options.draggable).toBe(false);
		map.fire('click', { latlng: { lat: 1, lng: 1 } });
		expect(route).toHaveBeenCalledTimes(1);
	});

	it('turns off Leaflet animations for people who prefer less motion', async () => {
		restoreMotion = mockReducedMotion(true);
		render(MapRouting, { route, origin, destination });
		const map = await waitForMap();
		expect(map.options.zoomAnimation).toBe(false);
		expect(map.options.fadeAnimation).toBe(false);
	});

	it('removes the map when it leaves the page', async () => {
		const { unmount } = render(MapRouting, { route });
		const map = await waitForMap();
		unmount();
		expect(map.remove).toHaveBeenCalledTimes(1);
		expect(map.attributionControl.removeAttribution).toHaveBeenCalledWith(
			map.attributionControl.addAttribution.mock.calls[0][0]
		);
	});
});
