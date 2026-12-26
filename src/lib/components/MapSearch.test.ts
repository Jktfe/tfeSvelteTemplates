import { render, fireEvent, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	leafletMock,
	mockReducedMotion,
	resetLeafletMock,
	waitForMap
} from '$lib/testing/leafletMock';
import MapSearch, { type GeoSearchResult } from './MapSearch.svelte';

vi.mock('leaflet', async () => (await import('$lib/testing/leafletMock')).leafletModule);

const manchester: GeoSearchResult = {
	displayName: 'Manchester, Greater Manchester, England, United Kingdom',
	position: { lat: 53.4794892, lng: -2.2451148 },
	boundingBox: [53.3, 53.6, -2.4, -2.1],
	type: 'city'
};
const sneaky: GeoSearchResult = {
	displayName: '<img src=x onerror=alert(1)>, Nowhere',
	position: { lat: 51.5, lng: -0.1 }
};

const box = () => screen.getByRole('searchbox', { name: 'Search for a location' });
const list = () => screen.queryByRole('list', { name: 'Places found' });
const place = (name: RegExp) => screen.findByRole('button', { name });

describe('MapSearch', () => {
	const search = vi.fn<(words: string, limit: number) => Promise<GeoSearchResult[]>>();
	let restoreMotion: (() => void) | undefined;

	beforeAll(async () => {
		await import('leaflet');
	});
	beforeEach(() => {
		resetLeafletMock();
		search.mockReset().mockResolvedValue([manchester, sneaky]);
	});
	afterEach(() => {
		restoreMotion?.();
		restoreMotion = undefined;
	});

	// Many search services forbid searching as someone types.
	it('sends nothing until someone presses Enter', async () => {
		render(MapSearch, { search, maxResults: 3 });
		await userEvent.type(box(), 'Man & Co');
		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(search).not.toHaveBeenCalled();

		await userEvent.keyboard('{Enter}');
		expect(search).toHaveBeenCalledExactlyOnceWith('Man & Co', 3);
		await waitFor(() => expect(screen.getByRole('status').textContent).toBe('2 places found'));
	});

	it('shows the newest search, even while an older one is still waiting', async () => {
		let answerOld: (found: GeoSearchResult[]) => void = () => {};
		search.mockReturnValueOnce(new Promise((resolve) => (answerOld = resolve)));
		render(MapSearch, { search });
		await userEvent.type(box(), 'Old{Enter}');
		await userEvent.clear(box());
		await userEvent.type(box(), 'Manchester{Enter}');
		await place(/Manchester/);
		answerOld([sneaky]);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(screen.getByRole('status').textContent).toBe('2 places found');
		expect(await place(/Manchester/)).toBeTruthy();
	});

	it('Escape gives up on a search that is still waiting', async () => {
		let reply: (found: GeoSearchResult[]) => void = () => {};
		search.mockReturnValueOnce(new Promise((resolve) => (reply = resolve)));
		render(MapSearch, { search });
		await userEvent.type(box(), 'Manchester{Enter}{Escape}');
		reply([manchester]);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(list()).toBeNull();
		expect(screen.getByRole('status').textContent).toBe('');
	});

	it('asks only once for the same words, and never for spaces', async () => {
		render(MapSearch, { search });
		await userEvent.type(box(), '   {Enter}');
		expect(search).not.toHaveBeenCalled();

		await userEvent.clear(box());
		await userEvent.type(box(), 'Leeds{Enter}');
		await waitFor(() => expect(list()).toBeTruthy());
		await userEvent.type(box(), '{Escape}');
		expect(list()).toBeNull();
		await userEvent.type(box(), ' {Enter}');
		await waitFor(() => expect(list()).toBeTruthy());
		expect(search).toHaveBeenCalledTimes(1);
	});

	it('goes to the place you pick and drops a pin', async () => {
		const onLocationSelect = vi.fn();
		render(MapSearch, { search, onLocationSelect });
		const map = await waitForMap();
		await userEvent.type(box(), 'Manchester{Enter}');
		await userEvent.click(await place(/Manchester/));

		await waitFor(() => expect(onLocationSelect).toHaveBeenCalledTimes(1));
		expect(onLocationSelect.mock.calls[0][0]).toMatchObject({
			position: { lat: 53.4794892, lng: -2.2451148 },
			boundingBox: [53.3, 53.6, -2.4, -2.1]
		});
		expect(leafletMock.markers).toHaveLength(1);
		expect(map.fitBounds).toHaveBeenCalledWith([[53.3, -2.4], [53.6, -2.1]], { animate: true });
		expect(box()).toHaveValue('Manchester');
		expect(list()).toBeNull();
		expect(document.activeElement).toBe(box());
	});

	it('moves through the places with the arrow keys, and closes with Escape', async () => {
		render(MapSearch, { search });
		await userEvent.type(box(), 'Manchester{Enter}');
		const first = await place(/Manchester/);
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(first);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		expect(document.activeElement).toBe(await place(/Nowhere/));
		await userEvent.keyboard('{Escape}');
		expect(list()).toBeNull();
		expect(document.activeElement).toBe(box());
	});

	it('lists two places that share a name', async () => {
		render(MapSearch, { search: async () => Array(2).fill({ displayName: 'High Street, Leeds', position: { lat: 1, lng: 1 } }) });
		await userEvent.type(box(), 'High Street{Enter}');
		expect(await screen.findAllByRole('button', { name: /High Street/ })).toHaveLength(2);
	});

	it('shows place names as words, never as HTML', async () => {
		restoreMotion = mockReducedMotion(true);
		render(MapSearch, { search });
		const map = await waitForMap();
		await userEvent.type(box(), 'nowhere{Enter}');
		await userEvent.click(await place(/Nowhere/));
		await waitFor(() => expect(leafletMock.markers).toHaveLength(1));
		const popup = leafletMock.markers[0].bindPopup.mock.calls[0][0] as unknown as HTMLElement;
		expect(popup.textContent).toBe('<img src=x onerror=alert(1)>');
		expect(popup.children).toHaveLength(0);
		// No area to fit, so it goes to the point, without gliding.
		expect(map.setView).toHaveBeenLastCalledWith({ lat: 51.5, lng: -0.1 }, 15, { animate: false });
	});

	it('says when nothing was found, and when the search failed', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
		search.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('Offline.'));
		render(MapSearch, { search });
		await userEvent.type(box(), 'zzz{Enter}');
		await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Nothing found for “zzz”.'));
		await userEvent.type(box(), 'y{Enter}');
		await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/didn't work/));
		expect(logged).toHaveBeenCalled();
		logged.mockRestore();

		await userEvent.keyboard('{Enter}'); // A failure isn't remembered, so you can try again.
		await waitFor(() => expect(list()).toBeTruthy());
	});

	it('emptying the box removes the pin and ignores a late answer', async () => {
		let reply: (found: GeoSearchResult[]) => void = () => {};
		render(MapSearch, { search });
		await waitForMap();
		await userEvent.type(box(), 'Manchester{Enter}');
		await userEvent.click(await place(/Manchester/));
		await waitFor(() => expect(leafletMock.markers).toHaveLength(1));

		search.mockReturnValueOnce(new Promise((resolve) => (reply = resolve)));
		await userEvent.type(box(), ' again{Enter}');
		expect(screen.getByRole('status').textContent).toBe('Searching…');
		await fireEvent.input(box(), { target: { value: '' } });
		reply([manchester]);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(list()).toBeNull();
		expect(screen.getByRole('status').textContent).toBe('');
		expect(leafletMock.markers[0].remove).toHaveBeenCalled();
	});
});
