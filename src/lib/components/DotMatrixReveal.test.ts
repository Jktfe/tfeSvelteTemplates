import { describe, it, expect } from 'vitest';
import { render, fireEvent, createEvent } from '@testing-library/svelte';
import DotMatrixReveal from './DotMatrixReveal.svelte';

const props = { src: '/cake.svg', alt: 'A slice of cake', revealSrc: '/dog.svg', revealAlt: 'A guilty dog' };

const setup = () => {
	const view = render(DotMatrixReveal, { props });
	return { ...view, button: view.getByRole('button') };
};

// jsdom has no PointerEvent, so say what did the pointing by hand.
const point = (node: Element, type: 'pointerEnter' | 'pointerLeave', pointerType: string) => {
	const event = createEvent[type](node);
	Object.defineProperty(event, 'pointerType', { value: pointerType });
	return fireEvent(node, event);
};

describe('DotMatrixReveal', () => {
	it('is a button named after whichever picture is on show', async () => {
		const { button, getByRole, queryByRole } = setup();
		expect(getByRole('button', { name: 'A slice of cake' })).toBe(button);
		await fireEvent.click(button);
		expect(getByRole('button', { name: 'A guilty dog' })).toBe(button);
		await fireEvent.click(button);
		expect(queryByRole('button', { name: 'A guilty dog' })).toBeNull();
	});

	it('gives a mouse a look, but not a finger', async () => {
		const { button } = setup();
		await point(button, 'pointerEnter', 'touch');
		expect(button.className).not.toContain('shown');
		await point(button, 'pointerEnter', 'mouse');
		expect(button.className).toContain('shown');
		await point(button, 'pointerLeave', 'mouse');
		expect(button.className).not.toContain('shown');
	});

	it('goes back on a second press with the mouse still there', async () => {
		const { button } = setup();
		await point(button, 'pointerEnter', 'mouse');
		await fireEvent.click(button);
		await fireEvent.click(button);
		expect(button.className).not.toContain('shown');
	});

	it('ignores the repeats of a held Enter, and nothing else', async () => {
		const { button } = setup();
		expect(await fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false);
		expect(await fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
		expect(await fireEvent.keyDown(button, { key: 'Tab', repeat: true })).toBe(true);
	});

	it('does not submit a form it happens to be in', () => {
		expect(setup().button.getAttribute('type')).toBe('button');
	});
});
