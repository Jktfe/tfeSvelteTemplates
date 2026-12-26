import { render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { path } from './Pendulum.svelte';
import Harness from './PendulumTestHarness.test.svelte';

// Real swinging is tested in real browsers: tests/pendulum.spec.ts

describe('path', () => {
	const degrees = path(20, 100);

	it('starts and ends hanging straight down', () => {
		expect(degrees[0]).toBeCloseTo(0);
		expect(degrees.at(-1)).toBeCloseTo(0);
	});

	it('never jumps, and never goes past the angle', () => {
		for (const [i, degree] of degrees.entries()) {
			expect(Math.abs(degree)).toBeLessThanOrEqual(20);
			if (i) expect(Math.abs(degree - degrees[i - 1])).toBeLessThan(7);
		}
	});

	it('swings more slowly when it is longer', () => {
		const crossings = (height: number) => path(20, height).filter((degree, i, all) => i && degree * all[i - 1] < 0).length;
		expect(crossings(100)).toBeGreaterThan(crossings(400));
	});

	it.each([0, 100_000])('copes with a height of %i', (height) => {
		const all = path(20, height);
		expect(all.every(Number.isFinite)).toBe(true);
		expect(Math.max(...all)).toBeGreaterThan(5);
	});
});

describe('Pendulum', () => {
	const animate = vi.fn();
	let running = 0;

	beforeEach(() => {
		running = 0;
		animate.mockClear();
		// jsdom can't animate, so stand in for it.
		HTMLElement.prototype.animate = animate;
		HTMLElement.prototype.getAnimations = () => Array(running).fill({});
	});

	afterEach(() => vi.unstubAllGlobals());

	const lessMotion = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));
	/** The furthest angle at the start of the last push. */
	const firstSwing = () => parseFloat(animate.mock.lastCall![0].transform[2].slice(7));

	it('swings when asked, either way', () => {
		lessMotion(false);
		const { component } = render(Harness);
		component.swing();
		expect(firstSwing()).toBeLessThan(0);
		component.swing(-1);
		expect(firstSwing()).toBeGreaterThan(0);
		expect(animate.mock.lastCall![1].composite).toBe('add');
	});

	it('does not go over the top when it is pushed again and again', () => {
		lessMotion(false);
		const { component } = render(Harness);
		running = 3;
		component.swing();
		expect(animate).not.toHaveBeenCalled();
	});

	it('stays still with less motion', () => {
		lessMotion(true);
		render(Harness).component.swing();
		expect(animate).not.toHaveBeenCalled();
	});

	it('hangs from a rope of the right length', () => {
		const { container } = render(Harness, { rope: 90 });
		expect(container.querySelector<HTMLElement>('.rope')!.style.height).toBe('90px');
	});
});
