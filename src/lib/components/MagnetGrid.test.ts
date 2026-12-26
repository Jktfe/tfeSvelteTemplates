import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import MagnetGrid, { type MagnetGridProps } from './MagnetGrid.svelte';

/** Draws a grid of tiles that are 10 pixels wide, with its corner at 100, 100. */
function draw(props: MagnetGridProps = {}) {
	const { container } = render(MagnetGrid, props);
	const grid = container.querySelector<HTMLElement>('.grid')!;
	const { cols = 12, rows = 6 } = props;
	vi.spyOn(grid, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, cols * 10, rows * 10));
	const tiles = [...grid.querySelectorAll<HTMLElement>('.tile')];
	return { grid, tiles, lean: (row: number, col: number) => tiles[row * cols + col].style.getPropertyValue('--lean').split(' ').map(parseFloat) };
}

/** Points at a place in the grid, counted in tiles. */
const point = (x: number, y: number) => fireEvent.pointerMove(window, { clientX: 100 + x * 10, clientY: 100 + y * 10 });

describe('MagnetGrid', () => {
	it('draws every tile, and tells each one where it is', () => {
		const cell = createRawSnippet((row: () => number, col: () => number) => ({ render: () => `<i>${row()},${col()}</i>` }));
		const { grid, tiles } = draw({ cols: 3, rows: 2, cell });
		expect(tiles.map((tile) => tile.textContent?.trim())).toEqual(['0,0', '0,1', '0,2', '1,0', '1,1', '1,2']);
		expect(grid.hasAttribute('inert')).toBe(true);
	});

	it('gathers round the pointer', async () => {
		const { lean } = draw();
		await point(5, 2.5);
		expect(lean(2, 5)[0]).toBeLessThan(0);
		expect(lean(2, 4)[0]).toBeGreaterThan(0);
	});

	it('backs away from it', async () => {
		const { lean } = draw({ repel: true });
		await point(5, 2.5);
		expect(lean(2, 5)[0]).toBeGreaterThan(0);
		expect(lean(2, 4)[0]).toBeLessThan(0);
	});

	it('copes with a pointer exactly in the middle of a tile', async () => {
		const { lean } = draw({ repel: true });
		await point(5.5, 2.5);
		expect(lean(2, 5).map(Math.abs)).toEqual([0, 0]);
	});

	it('keeps them in order, however far the reach', async () => {
		for (const repel of [true, false])
			for (const reach of [1, 3, 8]) {
				const { lean } = draw({ cols: 20, repel, reach });
				await point(9.8, 2.5);
				const places = Array.from({ length: 20 }, (_, col) => col + (lean(2, col)[0] || 0) / 100);
				expect(places).toEqual([...places].sort((a, b) => a - b));
			}
	});

	it('leaves tiles alone when they are out of reach', async () => {
		const { tiles } = draw();
		await point(1, 1);
		const leaning = () => tiles.filter((tile) => tile.hasAttribute('style') && tile.style.getPropertyValue('--lean'));
		expect(leaning().length).toBeGreaterThan(0);
		expect(leaning().length).toBeLessThan(20);
		await point(40, 1);
		expect(leaning()).toHaveLength(0);
	});
});
