/**
 * The slider and its keys, with a stubbed <audio>. happy-dom cannot decode sound,
 * so the drawn shape and click-to-seek are tested in tests/waveform.spec.ts.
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
	it('is a real range input, so mouse, touch and screen readers work', () => {
		render(WaveformSeekBar, { props: { audio: fakeAudio() } });
		const slider = screen.getByRole('slider', { name: 'Seek audio' }) as HTMLInputElement;
		expect(slider.type).toBe('range');
		expect(slider.min).toBe('0');
	});

	it('aria-valuetext speaks M:SS of M:SS once metadata loads', async () => {
		const audio = fakeAudio(125); // 2:05
		render(WaveformSeekBar, { props: { audio } });
		await fireEvent(audio, new Event('loadedmetadata'));
		const slider = screen.getByRole('slider');
		expect(slider.getAttribute('max')).toBe('125');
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

	it('still seeks where the song cannot be read, with flat bars', () => {
		const { container } = render(WaveformSeekBar, { props: { audio: fakeAudio() } });
		expect(container.querySelectorAll('.bar').length).toBeGreaterThan(10);
		expect(screen.getByRole('slider')).toBeTruthy();
	});

	it('puts the song back when a touch turns out to be a page scroll', async () => {
		const audio = fakeAudio(120);
		render(WaveformSeekBar, { props: { audio } });
		await fireEvent(audio, new Event('loadedmetadata'));
		audio.currentTime = 12;
		await fireEvent(audio, new Event('timeupdate'));
		const slider = screen.getByRole('slider') as HTMLInputElement;
		await fireEvent.pointerDown(slider);
		await fireEvent.input(slider, { target: { value: '80' } });
		expect(audio.currentTime).toBe(80);
		await fireEvent.pointerCancel(slider);
		expect(audio.currentTime).toBe(12);
	});
});
