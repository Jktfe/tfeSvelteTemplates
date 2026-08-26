/**
 * ============================================================
 * GestureGate Tests
 * ============================================================
 *
 * Covers the pure gesture-recognition maths (exported from the
 * component's module script so they're unit-testable in isolation):
 *   ✓ A well-drawn circle passes matchCircle
 *   ✓ An open arc fails closure
 *   ✓ A scribble fails roundness
 *   ✓ A straight-ish stroke passes matchLine, a wiggly one fails
 *   ✓ A check-mark stroke passes matchCheck
 *   ✓ matchCircle honours the tolerance prop
 *
 * Run:
 *   bun run test -- GestureGate
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import {
	matchCircle,
	matchLine,
	matchCheck,
	windingAngle,
	roundnessCV,
	centroid,
	type Point
} from './GestureGate.svelte';

/* ---------- synthetic stroke helpers ---------- */

/** A closed circle of radius r centred at (cx, cy), sampled n times. */
function circlePoints(cx = 100, cy = 100, r = 50, n = 48): Point[] {
	const pts: Point[] = [];
	for (let i = 0; i <= n; i++) {
		const a = (i / n) * Math.PI * 2;
		pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
	}
	return pts;
}

/** An open arc (240°) — fails closure. */
function arcPoints(): Point[] {
	const pts: Point[] = [];
	for (let i = 0; i <= 32; i++) {
		const a = (i / 32) * Math.PI * 1.33;
		pts.push({ x: 100 + 50 * Math.cos(a), y: 100 + 50 * Math.sin(a) });
	}
	return pts;
}

/** A zigzag scribble — fails roundness. */
function scribblePoints(): Point[] {
	const pts: Point[] = [];
	for (let i = 0; i < 40; i++) {
		pts.push({ x: 50 + i * 3, y: 100 + (i % 2 === 0 ? -30 : 30) });
	}
	return pts;
}

/** A mostly-straight horizontal stroke with small hand jitter. */
function linePoints(): Point[] {
	const pts: Point[] = [];
	for (let i = 0; i <= 20; i++) {
		pts.push({ x: 20 + i * 10, y: 100 + Math.sin(i) * 2 });
	}
	return pts;
}

/** A check mark: down-right, then up-right past the start height. */
function checkPoints(): Point[] {
	const pts: Point[] = [];
	for (let i = 0; i <= 10; i++) pts.push({ x: 20 + i * 4, y: 60 + i * 5 }); // down
	for (let i = 1; i <= 14; i++) pts.push({ x: 60 + i * 6, y: 110 - i * 8 }); // up past start
	return pts;
}

describe('GestureGate recognition maths', () => {
	it('accepts a well-drawn circle', () => {
		expect(matchCircle(circlePoints())).toBe(true);
	});

	it('rejects an open arc (closure)', () => {
		expect(matchCircle(arcPoints())).toBe(false);
	});

	it('rejects a scribble (roundness)', () => {
		expect(matchCircle(scribblePoints())).toBe(false);
	});

	it('winding angle is ~2π for a full circle', () => {
		const pts = circlePoints();
		const { cx, cy } = centroid(pts);
		expect(Math.abs(windingAngle(pts, cx, cy))).toBeGreaterThan(5.5);
	});

	it('roundness CV is near zero for a clean circle', () => {
		const pts = circlePoints();
		const { cx, cy } = centroid(pts);
		expect(roundnessCV(pts, cx, cy)).toBeLessThan(0.05);
	});

	it('accepts a hand-drawn straight line', () => {
		expect(matchLine(linePoints())).toBe(true);
	});

	it('rejects a circle as a line', () => {
		expect(matchLine(circlePoints())).toBe(false);
	});

	it('accepts a check-mark stroke', () => {
		expect(matchCheck(checkPoints())).toBe(true);
	});

	it('rejects a straight line as a check', () => {
		expect(matchCheck(linePoints())).toBe(false);
	});

	it('tolerance widens acceptance for wobbly circles', () => {
		// Radius oscillates ±40% — should fail strict, pass loose
		const pts: Point[] = [];
		for (let i = 0; i <= 48; i++) {
			const a = (i / 48) * Math.PI * 2;
			const r = 50 * (1 + 0.3 * Math.sin(a * 3));
			pts.push({ x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) });
		}
		expect(matchCircle(pts, 0.1)).toBe(false);
		expect(matchCircle(pts, 0.5)).toBe(true);
	});
});
