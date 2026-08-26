/**
 * ============================================================
 * VelocityCurl Tests
 * ============================================================
 *
 * Covers the exported sampler (the component's only logic):
 *   ✓ Rests at zero before any scroll
 *   ✓ Fast scroll rises quickly (fast attack)
 *   ✓ Activity decays slowly when scrolling stops (slow release)
 *   ✓ dt clamping survives huge gaps (background-tab wakeup)
 *   ✓ Activity saturates at 1
 *   ✓ reset() returns to rest
 *
 * Run:
 *   bun run test -- VelocityCurl
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { createVelocitySampler } from './VelocityCurl.svelte';

describe('VelocityCurl sampler', () => {
	it('rests at zero before any scroll', () => {
		const s = createVelocitySampler();
		expect(s.sample(0, 16.7)).toBe(0);
	});

	it('rises fast on hard scroll (fast attack)', () => {
		const s = createVelocitySampler();
		s.sample(0, 16.7);
		const v = s.sample(500, 16.7); // ~30px/ms ≈ very fast
		expect(v).toBeGreaterThan(0.3);
	});

	it('decays slowly when scrolling stops (slow release)', () => {
		const s = createVelocitySampler();
		s.sample(0, 16.7);
		s.sample(500, 16.7); // spike
		const still = s.sample(500, 16.7); // no movement
		expect(still).toBeGreaterThan(0); // still settling, not snapped to 0
		expect(still).toBeLessThan(1);
	});

	it('clamps dt so a backgrounded-tab wakeup cannot spike', () => {
		const s = createVelocitySampler();
		s.sample(0, 16.7);
		const v = s.sample(50, 60_000); // minute-long gap, tiny scroll
		expect(v).toBeLessThanOrEqual(1);
		expect(Number.isFinite(v)).toBe(true);
	});

	it('saturates at 1', () => {
		const s = createVelocitySampler();
		s.sample(0, 16.7);
		let v = 0;
		for (let i = 0; i < 40; i++) v = s.sample(i * 400, 16.7);
		expect(v).toBeLessThanOrEqual(1);
		expect(v).toBeGreaterThan(0.9);
	});

	it('reset() returns to rest', () => {
		const s = createVelocitySampler();
		s.sample(0, 16.7);
		s.sample(500, 16.7);
		s.reset();
		expect(s.value).toBe(0);
		expect(s.sample(0, 16.7)).toBe(0);
	});
});
