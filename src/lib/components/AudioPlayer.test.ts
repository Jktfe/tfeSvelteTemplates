import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import AudioPlayer from './AudioPlayer.svelte';

// The pretend browser can't play sounds. tests/audioplayer.spec.ts tries it in real ones.
const setup = (props = {}) => {
	const { container, rerender } = render(AudioPlayer, { src: '/fridge.mp3', title: 'Fridge, 3am', ...props });
	const audio = container.querySelector('audio')!;
	audio.pause = vi.fn();
	return { container, rerender, audio };
};

describe('AudioPlayer', () => {
	it('shows the name, and only shows a maker and a picture if there are any', async () => {
		const { container, rerender } = setup();
		expect(container.querySelector('.title')!.textContent).toBe('Fridge, 3am');
		expect(container.querySelector('.artist, img')).toBeNull();
		await rerender({ artist: 'The Kitchen', picture: '/fridge.svg' });
		expect(container.querySelector('.artist')!.textContent).toBe('The Kitchen');
		expect(container.querySelector('img')!.alt).toBe('');
	});

	it('draws a cover of your own in place of the picture', () => {
		const cover = createRawSnippet(() => ({ render: () => '<b>Mine</b>' }));
		const { container } = setup({ picture: '/fridge.svg', cover });
		expect(container.querySelector('.picture')!.textContent).toBe('Mine');
		expect(container.querySelector('img')).toBeNull();
	});

	it('passes anything else to the audio', () => {
		const onended = vi.fn();
		const { audio } = setup({ loop: true, preload: 'none', onended });
		expect(audio.loop).toBe(true);
		expect(audio.preload).toBe('none');
		audio.dispatchEvent(new Event('ended'));
		expect(onended).toHaveBeenCalledOnce();
	});

	it('runs your own handlers as well as ours', () => {
		const yours = { onwaiting: vi.fn(), onplaying: vi.fn(), onpause: vi.fn(), onerror: vi.fn(), onloadstart: vi.fn(), onplay: vi.fn() };
		const { audio } = setup(yours);
		for (const [name, handler] of Object.entries(yours)) {
			audio.dispatchEvent(new Event(name.slice(2)));
			expect(handler, name).toHaveBeenCalledOnce();
		}
	});

	it('starts muted if you ask it to', async () => {
		const { container, audio } = setup({ muted: true });
		const button = container.querySelector('.mute')!;
		expect(audio.muted).toBe(true);
		expect(button.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(button);
		expect(audio.muted).toBe(false);
	});

	it('tells the lock screen when the title changes, as a radio station’s does', async () => {
		vi.stubGlobal('MediaMetadata', class { constructor(public about: { title: string }) {} });
		const mediaSession = { metadata: undefined as { about: { title: string } } | undefined };
		Object.defineProperty(navigator, 'mediaSession', { value: mediaSession, configurable: true });
		const { audio, rerender } = setup({ title: 'The news' });
		await tick();
		expect(mediaSession.metadata).toBeUndefined(); // It isn't playing yet.

		Object.defineProperty(audio, 'paused', { value: false });
		await fireEvent(audio, new Event('play'));
		expect(mediaSession.metadata!.about.title).toBe('The news');
		await rerender({ title: 'The weather' });
		expect(mediaSession.metadata!.about.title).toBe('The weather');
		vi.unstubAllGlobals();
		Reflect.deleteProperty(navigator, 'mediaSession');
	});

	it('says when it is waiting, and when it won’t load, and stops saying so for a new sound', async () => {
		const { container, audio } = setup();
		const message = container.querySelector('[role=status]')!;
		await fireEvent(audio, new Event('waiting'));
		expect(message.textContent).toBe('Loading…');
		await fireEvent(audio, new Event('playing'));
		expect(message.textContent).toBe('');
		await fireEvent(audio, new Event('error'));
		expect(message.textContent).toBe('This sound won’t load.');
		await fireEvent(audio, new Event('loadstart'));
		expect(message.textContent).toBe('');
	});
});
