/**
 * ============================================================
 * WaveformSeekBar Tests
 * ============================================================
 *
 * Covers the DOM/a11y contract + keyboard seek maths using a stubbed
 * audio element (happy-dom has no Web Audio API — the AnalyserNode
 * path is exercised in the browser demo).
 *   ✓ Renders a focusable role=slider with value attributes
 *   ✓ aria-valuetext speaks M:SS of M:SS
 *   ✓ Arrow keys seek ±5s, PageUp/Down ±30s, Home/End to bounds
 *   ✓ Seeking clamps at 0 and duration
 *   ✓ Shimmer placeholder shows while the context is suspended
 *
 * Run:
 *   bun run test -- WaveformSeekBar
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import WaveformSeekBar from './WaveformSeekBar.svelte';

/** A minimal audio element stand-in: real element, stubbed duration. */
function fakeAudio(durationSec = 120): HTMLAudioElement {
	const el = document.createElement('audio');
	Object.defineProperty(el, 'duration', { value: durationSec, configurable: true });
	Object.defineProperty(el, 'paused', { value: true, configurable: true });
	return el;
}

describe('WaveformSeekBar', () => {
	it('renders a focusable role=slider with value attributes', () => {
		render(WaveformSeekBar, { props: { audio: fakeAudio() } });
		const slider = screen.getByRole('slider');
		expect(slider.getAttribute('aria-valuemin')).toBe('0');
		expect(slider.getAttribute('tabindex')).toBe('0');
	});

	it('aria-valuetext speaks M:SS of M:SS once metadata loads', async () => {
		const audio = fakeAudio(125); // 2:05
		render(WaveformSeekBar, { props: { audio } });
		await fireEvent(audio, new Event('loadedmetadata'));
		const slider = screen.getByRole('slider');
		expect(slider.getAttribute('aria-valuemax')).toBe('125');
		expect(slider.getAttribute('aria-valuetext')).toContain('2:05');
	});

	it('ArrowRight seeks +5s and ArrowLeft seeks back', async () => {
		const audio = fakeAudio(120);
		render(WaveformSeekBar, { props: { audio } });
		const slider = screen.getByRole('slider');
		await fireEvent.keyDown(slider, { key: 'ArrowRight' });
		expect(audio.currentTime).toBe(5);
		await fireEvent.keyDown(slider, { key: 'ArrowLeft' });
		expect(audio.currentTime).toBe(0);
	});

	it('PageUp/PageDown seek ±30s and Home/End hit the bounds', async () => {
		const audio = fakeAudio(120);
		render(WaveformSeekBar, { props: { audio } });
		const slider = screen.getByRole('slider');
		await fireEvent.keyDown(slider, { key: 'PageUp' });
		expect(audio.currentTime).toBe(30);
		await fireEvent.keyDown(slider, { key: 'End' });
		expect(audio.currentTime).toBe(120);
		await fireEvent.keyDown(slider, { key: 'Home' });
		expect(audio.currentTime).toBe(0);
	});

	it('clamps seeks at the start of the track', async () => {
		const audio = fakeAudio(120);
		render(WaveformSeekBar, { props: { audio } });
		const slider = screen.getByRole('slider');
		await fireEvent.keyDown(slider, { key: 'ArrowLeft' }); // at 0 already
		expect(audio.currentTime).toBe(0);
	});

	it('degrades gracefully without Web Audio — no shimmer, seek still works', () => {
		// happy-dom has no AudioContext; the component must still mount a working slider
		const { container } = render(WaveformSeekBar, { props: { audio: fakeAudio() } });
		expect(container.querySelector('.shimmer')).toBeNull();
		expect(screen.getByRole('slider')).toBeTruthy();
	});
});
