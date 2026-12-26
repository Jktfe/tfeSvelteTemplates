import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import FlowChart, { type FlowArrow, type FlowBox } from './FlowChart.svelte';

const boxes: FlowBox[] = [
	{ id: 'a', text: 'Start', x: 100, y: 100 },
	{ id: 'b', text: 'Ready?', x: 100, y: 200 },
	{ id: 'c', text: 'Go', x: 300, y: 200 }
];
const arrows: FlowArrow[] = [
	{ from: 'a', to: 'b' },
	{ from: 'b', to: 'c', text: 'yes' }
];
const paths = (container: HTMLElement) => [...container.querySelectorAll('.paper > svg path')].map((path) => path.getAttribute('d'));

describe('FlowChart', () => {
	it('draws each arrow from the middle of one box to the middle of the next', () => {
		const { container } = render(FlowChart, { boxes, arrows });
		expect(paths(container)).toEqual(['M100 100Q100 150 100 200', 'M100 200Q200 200 300 200']);
	});

	it('bends both arrows when two boxes point at each other', () => {
		const { container } = render(FlowChart, { boxes, arrows: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] });
		expect(paths(container)).toEqual(['M100 100Q44 150 100 200', 'M100 200Q156 150 100 100']);
	});

	it('leaves out an arrow to a box that is not there', () => {
		const { container } = render(FlowChart, { boxes, arrows: [{ from: 'a', to: 'nowhere' }] });
		expect(paths(container)).toEqual([]);
	});

	it('draws an arrow once, even if the list has it twice', () => {
		const { container } = render(FlowChart, { boxes, arrows: [...arrows, { from: 'a', to: 'b', text: 'again' }] });
		expect(paths(container)).toHaveLength(2);
	});

	it('tells screen readers where each box leads', () => {
		render(FlowChart, { boxes, arrows });
		expect(screen.getByRole('button', { name: 'Ready? Goes to yes: Go' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Arrow from Ready? to Go: yes' })).toBeTruthy();
	});

	it('never changes the lists it was given', async () => {
		const before = JSON.stringify({ boxes, arrows });
		const { container } = render(FlowChart, { boxes, arrows });
		const start = container.querySelector<HTMLElement>('[data-name="a"]')!;
		start.focus();
		await fireEvent.keyDown(start, { key: 'ArrowDown' });
		expect(start.closest('li')!.style.top).toBe('112px'); // It snapped to the grid, then moved.
		await fireEvent.keyDown(start, { key: 'Delete' });
		expect(container.querySelectorAll('[data-box]')).toHaveLength(2);
		expect(JSON.stringify({ boxes, arrows })).toBe(before);
	});

	it('gives a new box an id that is not taken', async () => {
		const { container } = render(FlowChart, { boxes: [{ id: 'box-2', text: 'Taken', x: 80, y: 80 }], arrows: [] });
		await fireEvent.click(screen.getByRole('button', { name: 'Add box' }));
		await tick();
		expect([...container.querySelectorAll<HTMLElement>('[data-box]')].map((box) => box.dataset.box)).toEqual(['box-2', 'box-3']);
	});
});
