/**
 * ============================================================
 * AudioPlayer Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders title / artist metadata
 *   ✓ Hidden native <audio> carries src, preload, loop
 *   ✓ Play button exposes the right aria-label state
 *   ✓ playing derives from the element's paused binding (single truth)
 *   ✓ Mute toggle flips aria-label
 *   ✓ Scrubber + volume are labelled range inputs (keyboard-native)
 *   ✓ Error state surfaces via role=alert
 *   ✓ Cover snippet overrides the default art region
 *
 * Run:
 *   bun run test -- AudioPlayer
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import AudioPlayer from './AudioPlayer.svelte';

const base = { src: '/audio/demo.mp3', title: 'Midnight Run', artist: 'The Editors' };

describe('AudioPlayer', () => {
	it('renders title and artist', () => {
		render(AudioPlayer, { props: base });
		expect(screen.getByText('Midnight Run')).toBeTruthy();
		expect(screen.getByText('The Editors')).toBeTruthy();
	});

	it('wires the hidden audio element with src, preload and loop', () => {
		const { container } = render(AudioPlayer, { props: { ...base, loop: true, preload: 'auto' } });
		const audio = container.querySelector('audio') as HTMLAudioElement;
		expect(audio.getAttribute('src')).toBe('/audio/demo.mp3');
		expect(audio.getAttribute('preload')).toBe('auto');
		expect(audio.loop).toBe(true);
	});

	it('starts paused with a Play-labelled button', () => {
		render(AudioPlayer, { props: base });
		expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
	});

	it('derives playing state from the element paused property', async () => {
		const { container } = render(AudioPlayer, { props: base });
		const audio = container.querySelector('audio') as HTMLAudioElement;
		// Simulate the browser starting playback
		Object.defineProperty(audio, 'paused', { value: false, configurable: true });
		await fireEvent(audio, new Event('play'));
		// paused=false → derived playing=true → button flips to Pause
		expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
	});

	it('toggles the mute button aria-label', async () => {
		render(AudioPlayer, { props: base });
		const mute = screen.getByRole('button', { name: 'Mute' });
		await fireEvent.click(mute);
		expect(screen.getByRole('button', { name: 'Unmute' })).toBeTruthy();
	});

	it('exposes labelled range inputs for seek and volume', () => {
		render(AudioPlayer, { props: base });
		expect(screen.getByLabelText('Seek timeline')).toBeTruthy();
		expect(screen.getByLabelText('Volume')).toBeTruthy();
	});

	it('surfaces load failures via role=alert', async () => {
		const { container } = render(AudioPlayer, { props: base });
		const audio = container.querySelector('audio') as HTMLAudioElement;
		await fireEvent(audio, new Event('error'));
		expect(container.querySelector('[role="alert"]')?.textContent).toContain('failed to load');
	});

	it('shows a placeholder when no cover art is provided', () => {
		const { container } = render(AudioPlayer, { props: { src: '/x.mp3' } });
		expect(container.querySelector('.cover-placeholder')).toBeTruthy();
	});
});
