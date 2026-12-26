import { describe, expect, it } from 'vitest';
import { cardWidth, pose } from '../InteractiveCards.svelte';

describe.each([[320, 760], [1440, 900], [844, 320]])('gallery at %i × %i', (w, h) => {
	const at = (i: number, progress = 0, count = 7) => pose(i, count, w, h, progress);

	it('centres a single painting without dividing by zero', () => {
		expect(at(0, 0, 1)).toMatchObject({ x: w / 2, y: h / 2, angle: 0 });
	});

	it('keeps the middle on top and fans symmetrically to each side', () => {
		const left = at(0), middle = at(3), right = at(6);
		expect(middle.x).toBe(w / 2);
		expect(middle.layer).toBeGreaterThan(at(2).layer);
		expect(middle.layer).toBeGreaterThan(at(4).layer);
		expect(left.x + right.x).toBeCloseTo(w);
		expect(left.angle).toBe(-right.angle);
		expect(left.y).toBe(right.y);
		expect(left.y).toBeGreaterThan(middle.y);
	});

	it('brings the cards upright in the first fifth of the scroll', () => {
		expect(at(0, 0.1).angle).toBeCloseTo(at(0).angle / 2);
		expect(at(0, 0.2).angle).toBeCloseTo(0);
		expect(at(0, 0.2).y).toBeLessThan(at(1, 0.2).y);
		expect(at(3, 0.2).x).toBeGreaterThan(w * 0.4);
	});

	it('wraps a whole card outside the frame at either end', () => {
		const half = cardWidth(w, h) * 2 / 3;
		expect(at(0, 0.83999).y - half).toBeGreaterThan(h);
		expect(at(0, 0.84001).y + half).toBeLessThan(0);
	});

	it('fits a short stage and bounds a large fan', () => {
		expect(cardWidth(w, h)).toBeLessThanOrEqual(h * 0.4 + 1);
		expect(at(0, 0, 32).x).toBeGreaterThan(0);
		expect(at(31, 0, 32).x).toBeLessThan(w);
	});
});

it('uses smaller prints for narrower or shorter windows', () => {
	expect(cardWidth(320, 900)).toBeLessThan(cardWidth(1280, 900));
	expect(cardWidth(1280, 480)).toBeLessThan(cardWidth(1280, 900));
});
