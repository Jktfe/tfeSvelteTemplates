import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import PaintChart, { ink, seaside } from './PaintChart.svelte';

describe('PaintChart', () => {
	it('chooses ink by relative luminance, including middle greys', () => {
		expect(ink('#000000')).toBe('#fff');
		expect(ink('#FFFFFF')).toBe('#000');
		expect(ink('#777777')).toBe('#000');
		expect(ink('#757575')).toBe('#fff');
	});

	it('gives each colour a name, value and button', () => {
		render(PaintChart);
		for (const paint of seaside) {
			expect(screen.getByRole('button', { name: 'Copy ' + paint.name + ' ' + paint.hex })).toBeTruthy();
		}
	});

	it('explains an empty collection', () => {
		render(PaintChart, { paints: [] });
		expect(screen.queryByRole('button')).toBeNull();
		expect(screen.getByText(/No colours/)).toBeTruthy();
	});

	it('disables malformed values without losing the other samples', () => {
		render(PaintChart, { paints: [{ name: 'Tea', hex: 'red' }, ...seaside] });
		expect(screen.getByRole('button', { name: /invalid colour/ }).hasAttribute('disabled')).toBe(true);
		expect(screen.getAllByRole('button')).toHaveLength(seaside.length + 1);
	});

	it('keeps the latest confirmation when the first clipboard request finishes late', async () => {
		let finish!: () => void;
		const writeText = vi.fn().mockImplementationOnce(() => new Promise<void>(resolve => {
			finish = resolve;
		})).mockResolvedValue(undefined);
		const old = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
		Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
		try {
			const { rerender } = render(PaintChart);
			const [first, second] = screen.getAllByRole('button');
			await fireEvent.click(first);
			await fireEvent.click(second);
			finish();
			await Promise.resolve();
			expect(writeText).toHaveBeenLastCalledWith(seaside[1].hex);
			expect(screen.getByRole('status').textContent).toContain(seaside[1].name);
			await rerender({ paints: seaside.slice(2) });
			expect(screen.getByRole('status').textContent?.trim()).toBe('');
		} finally {
			if (old) Object.defineProperty(navigator, 'clipboard', old);
			else Reflect.deleteProperty(navigator, 'clipboard');
		}
	});
});
