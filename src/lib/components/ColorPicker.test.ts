import { describe, it, expect } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import ColorPicker from './ColorPicker.svelte';

const square = () => screen.getByRole('slider', { name: 'Saturation and brightness' });
const hue = () => screen.getByRole('slider', { name: 'Hue' }) as HTMLInputElement;
const hex = () => screen.getByLabelText('Hex colour value') as HTMLInputElement;
const press = async (key: string, times = 1) => {
	for (let i = 0; i < times; i++) await fireEvent.keyDown(square(), { key, shiftKey: true });
};

describe('ColorPicker', () => {
	it('is a named group with a square, a native hue slider, a hex box and presets', () => {
		render(ColorPicker, { label: 'Brand colour', value: '#ff0000', swatches: ['#123456'] });
		expect(screen.getByRole('group', { name: 'Brand colour' })).toBeTruthy();
		expect(square()).toBeTruthy();
		expect(hue().type).toBe('range');
		expect(hex().value).toBe('#ff0000');
		expect(screen.getByLabelText('Select colour #123456')).toBeTruthy();
	});

	it('takes a preset, and marks it as the one chosen', async () => {
		render(ColorPicker, { value: '#ffffff', swatches: ['#00ff00', '#123456'] });
		const green = screen.getByLabelText('Select colour #00ff00');
		await fireEvent.click(green);
		expect(hex().value).toBe('#00ff00');
		expect(green.getAttribute('aria-pressed')).toBe('true');
		expect(hue().value).toBe('120');
	});

	it('takes a typed or pasted colour, and puts nonsense back', async () => {
		render(ColorPicker, { value: '#3b82f6' });
		await fireEvent.change(hex(), { target: { value: '0F0' } });
		expect(hex().value).toBe('#00ff00');
		await fireEvent.change(hex(), { target: { value: 'soup' } });
		expect(hex().value).toBe('#00ff00');
	});

	it('keeps its hue through black and white', async () => {
		render(ColorPicker, { value: '#3b82f6' });
		const blue = hue().value;
		await press('ArrowDown', 10);
		expect(hex().value).toBe('#000000');
		expect(hue().value).toBe(blue);
		await press('ArrowUp', 10);
		await press('ArrowLeft', 10);
		expect(hex().value).toBe('#ffffff');
		expect(hue().value).toBe(blue);
	});

	it('keeps its hue when the page hands it a grey', async () => {
		const view = render(ColorPicker, { value: '#3b82f6' });
		const blue = hue().value;
		await view.rerender({ value: '#808080' });
		expect(hex().value).toBe('#808080');
		expect(hue().value).toBe(blue);
	});

	it('puts the colour back when a touch turns out to be a page scroll', async () => {
		render(ColorPicker, { value: '#3b82f6' });
		await fireEvent.pointerDown(hue(), { pointerId: 1 });
		await fireEvent.input(hue(), { target: { value: '0' } });
		expect(hex().value).not.toBe('#3b82f6');
		await fireEvent.pointerCancel(hue(), { pointerId: 1 });
		expect(hex().value).toBe('#3b82f6');
		await fireEvent.pointerDown(square(), { pointerId: 2, clientX: 0, clientY: 0 });
		await fireEvent.pointerCancel(square(), { pointerId: 2 });
		expect(hex().value).toBe('#3b82f6');
	});
});
