import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import Harness from './Tilt3DTestHarness.test.svelte';

// Turning, easing and scrolling are tested in real browsers: tests/tilt3d.spec.ts

describe('Tilt3D', () => {
	function setup(props = {}) {
		const { container } = render(Harness, props);
		const outside = container.querySelector<HTMLElement>('.tilt')!;
		const card = container.querySelector<HTMLElement>('.tfe-tilt-card')!;
		outside.getBoundingClientRect = () => new DOMRect(100, 100, 200, 100);
		return {
			container,
			card,
			turn: () => ['--turn-x', '--turn-y'].map((name) => parseFloat(card.style.getPropertyValue(name))),
			async point(clientX: number, clientY: number, pointerType = 'mouse') {
				const event = new MouseEvent('pointermove', { clientX, clientY, bubbles: true });
				Object.defineProperty(event, 'pointerType', { value: pointerType });
				outside.dispatchEvent(event);
				await tick();
			},
			async leave() {
				outside.dispatchEvent(new MouseEvent('pointerleave'));
				await tick();
			}
		};
	}

	it.each([
		['the middle', 200, 150, [0, 0]],
		['the top left', 100, 100, [10, -10]],
		['the bottom right', 300, 200, [-10, 10]],
		['half-way to the right', 250, 150, [0, 5]]
	])('turns the right way for %s', async (_, x, y, expected) => {
		const { point, turn, card } = setup({ maxTilt: 10 });
		await point(x, y);
		expect(card).toHaveClass('tilted');
		turn().forEach((angle, i) => expect(angle).toBeCloseTo(expected[i]));
	});

	it('goes flat when the pointer leaves', async () => {
		const { point, leave, card } = setup();
		await point(100, 100);
		await leave();
		expect(card).not.toHaveClass('tilted');
	});

	it('ignores touch, but follows a pen', async () => {
		const { point, card } = setup();
		await point(100, 100, 'touch');
		expect(card).not.toHaveClass('tilted');
		await point(100, 100, 'pen');
		expect(card).toHaveClass('tilted');
	});

	it('gives the light the same corners as the card', async () => {
		const { point, container } = setup();
		await point(100, 100);
		expect(container.querySelector<HTMLElement>('.glare')!.style.borderRadius).toBe('16px');
	});

	it('can leave out the light', () => {
		expect(setup({ glare: false }).container.querySelector('.glare')).toBeNull();
	});
});
