import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import RangeSlider from './RangeSlider.svelte';

// Pressing, dragging and pulling the handles apart need a real browser: see tests/range-slider.spec.ts.

const handles = () => screen.getAllByRole<HTMLInputElement>('slider');
const slide = (at: number, value: string) => fireEvent.input(handles()[at], { target: { value } });

it('gives the group and each handle a name', () => {
	render(RangeSlider, { label: 'Porridge', lowLabel: 'coolest', highLabel: 'hottest' });
	expect(screen.getByRole('group', { name: 'Porridge' })).toBeInTheDocument();
	expect(handles()[0]).toHaveAccessibleName('Porridge, coolest');
	expect(handles()[1]).toHaveAccessibleName('Porridge, hottest');
});

it('starts at both ends if you leave the numbers out', () => {
	render(RangeSlider, { label: 'Porridge', min: 10, max: 90 });
	expect(handles().map((handle) => handle.value)).toEqual(['10', '90']);
});

it('tells a screen reader just what everybody else sees', async () => {
	render(RangeSlider, { label: 'Porridge', low: 40, high: 60, format: (n) => `${n}°` });
	await slide(0, '45');
	expect(screen.getByRole('group')).toHaveTextContent('45° – 60°');
	expect(handles().map((handle) => handle.getAttribute('aria-valuetext'))).toEqual(['45°', '60°']);
});

it('never lets the handles cross, however hard you push', async () => {
	render(RangeSlider, { label: 'Porridge', low: 40, high: 60 });
	for (const push of ['90', '95']) {
		await slide(0, push);
		expect(handles().map((handle) => handle.value)).toEqual(['60', '60']);
	}
	await slide(0, '30');
	await slide(1, '10');
	expect(handles().map((handle) => handle.value)).toEqual(['30', '30']);
});

it('sends both numbers in a form, and a reset takes both back, even past each other', async () => {
	const form = document.body.appendChild(document.createElement('form'));
	render(RangeSlider, { target: form, props: { label: 'Porridge', name: 'heat', low: 60, high: 80 } });
	await slide(0, '10');
	await slide(1, '20');
	expect(new FormData(form).getAll('heat')).toEqual(['10', '20']);
	form.reset();
	await waitFor(() => expect(screen.getByRole('group')).toHaveTextContent('60 – 80'));
	expect(handles().map((handle) => handle.value)).toEqual(['60', '80']);
	form.remove();
});

it('goes back when a finger was only scrolling the page', async () => {
	render(RangeSlider, { label: 'Porridge', low: 40, high: 60 });
	await fireEvent.pointerDown(handles()[1]);
	await slide(1, '90');
	await fireEvent.pointerCancel(handles()[1]);
	expect(handles().map((handle) => handle.value)).toEqual(['40', '60']);
});

it('colours nothing in when there is only one number to choose', () => {
	const { container } = render(RangeSlider, { label: 'Porridge', min: 5, max: 5 });
	const line = container.querySelector<HTMLElement>('.line')!;
	expect(['--low', '--high', '--middle'].map((name) => line.style.getPropertyValue(name))).toEqual(['0', '0', '0']);
});

it('sends nothing when it is disabled', () => {
	render(RangeSlider, { label: 'Porridge', disabled: true });
	for (const handle of handles()) expect(handle).toBeDisabled();
});
