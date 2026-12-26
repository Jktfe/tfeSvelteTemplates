import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import Slider from './Slider.svelte';

// Dragging, scrolling past with a finger, and right to left need a real browser: see tests/slider.spec.ts.

const slider = () => screen.getByRole<HTMLInputElement>('slider');

it('has a name, a number and its limits', () => {
	render(Slider, { label: 'Custard', value: 5, min: 2, max: 8, step: 0.5 });
	expect(slider()).toHaveAccessibleName('Custard');
	expect(slider()).toHaveValue('5');
	expect(slider()).toHaveAttribute('min', '2');
	expect(slider()).toHaveAttribute('max', '8');
	expect(slider()).toHaveAttribute('step', '0.5');
});

it('starts at the lowest number if you leave the value out', () => {
	render(Slider, { label: 'Custard', min: 20 });
	expect(slider()).toHaveValue('20');
	expect(screen.getByText('20')).toBeInTheDocument();
});

it('tells a screen reader just what everybody else sees', async () => {
	render(Slider, { label: 'Custard', value: 0.6, max: 1, step: 0.1, format: (n) => `${n * 100}%` });
	expect(screen.getByText('60%')).toBeInTheDocument();
	expect(slider()).toHaveAttribute('aria-valuetext', '60%');
	await fireEvent.input(slider(), { target: { value: '0.5' } });
	expect(slider()).toHaveAttribute('aria-valuetext', '50%');
});

it('passes everything else to the input', async () => {
	const onchange = vi.fn();
	render(Slider, { label: 'Custard', name: 'custard', disabled: true, onchange });
	expect(slider()).toHaveAttribute('name', 'custard');
	expect(slider()).toBeDisabled();
	await fireEvent.change(slider());
	expect(onchange).toHaveBeenCalledOnce();
});

it('keeps its label if you give it an id of your own', () => {
	render(Slider, { label: 'Custard', id: 'mine' });
	expect(screen.getByLabelText('Custard')).toBe(slider());
	expect(slider()).toHaveAttribute('id', 'mine');
});

it('colours nothing in when there is only one number to choose', () => {
	const { container } = render(Slider, { label: 'Custard', min: 5, max: 5 });
	expect(container.querySelector('.filled')).toHaveStyle({ width: '0%' });
});

it('goes back to where it started when its form is reset', async () => {
	const form = document.body.appendChild(document.createElement('form'));
	render(Slider, { target: form, props: { label: 'Custard', value: 30 } });
	await fireEvent.input(slider(), { target: { value: '90' } });
	expect(screen.getByText('90')).toBeInTheDocument();
	form.reset();
	expect(await screen.findByText('30')).toBeInTheDocument();
	expect(slider()).toHaveValue('30');
	form.remove();
});

it('goes back, and says so, when a finger was only scrolling the page', async () => {
	const oninput = vi.fn();
	render(Slider, { label: 'Custard', value: 30, oninput });
	await fireEvent.pointerDown(slider());
	await fireEvent.input(slider(), { target: { value: '90' } });
	await fireEvent.pointerCancel(slider());
	expect(slider()).toHaveValue('30');
	expect(screen.getByText('30')).toBeInTheDocument();
	expect(oninput).toHaveBeenCalledTimes(2);
});
