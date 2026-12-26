import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Lightbox, { type LightboxItem } from './Lightbox.svelte';

const items: LightboxItem[] = [
	{
		id: 'health',
		title: 'Health matrix',
		src: '/ComponentScreenshots/ComponentHealthMatrixShot.webp',
		alt: 'Health matrix screenshot'
	},
	{
		id: 'tokens',
		title: 'Theme tokens',
		src: '/ComponentScreenshots/ThemeTokenInspectorShot.webp',
		alt: 'Theme token screenshot'
	}
];

describe('Lightbox component', () => {
	it('renders media thumbnails', () => {
		render(Lightbox, { items });

		expect(screen.getByRole('button', { name: /Health matrix/ })).toBeTruthy();
		expect(screen.getByAltText('Theme token screenshot')).toBeTruthy();
	});

	it('uses the small copy in the gallery, or the full picture if there isn’t one', () => {
		render(Lightbox, { items: [{ ...items[0], small: '/small.webp' }, items[1]] });
		expect(screen.getByAltText(items[0].alt)).toHaveAttribute('src', '/small.webp');
		expect(screen.getByAltText(items[1].alt)).toHaveAttribute('src', items[1].src);
	});
});

describe('Lightbox keyboard and focus behaviour', () => {
	async function openFirst() {
		const user = userEvent.setup();
		render(Lightbox, { items });
		const trigger = screen.getByRole('button', { name: /Health matrix/ });
		await user.click(trigger);
		// Real browsers do this for us. tests/lightbox.spec.ts checks that, and Esc.
		screen.getByRole('button', { name: 'Close viewer' }).focus();
		return { user, trigger };
	}

	it('opens a dialog labelled by the current item', async () => {
		await openFirst();
		expect(screen.getByRole('dialog', { name: 'Health matrix' })).toBeTruthy();
	});

	it('restores focus to the trigger when closed via the Close button', async () => {
		const { user, trigger } = await openFirst();
		await user.click(screen.getByRole('button', { name: 'Close viewer' }));
		expect(screen.queryByRole('dialog')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it('steps through items with the arrow keys, wrapping at the ends', async () => {
		const { user } = await openFirst();
		expect(screen.getByText('1 / 2')).toBeTruthy();
		await user.keyboard('{ArrowRight}');
		expect(screen.getByRole('dialog', { name: 'Theme tokens' })).toBeTruthy();
		expect(screen.getByText('2 / 2')).toBeTruthy();
		await user.keyboard('{ArrowRight}');
		expect(screen.getByText('1 / 2')).toBeTruthy();
		await user.keyboard('{ArrowLeft}');
		expect(screen.getByText('2 / 2')).toBeTruthy();
	});

	it('hides previous/next controls and ignores arrows for a single item', async () => {
		const user = userEvent.setup();
		render(Lightbox, { items: [items[0]] });
		await user.click(screen.getByRole('button', { name: /Health matrix/ }));
		expect(screen.queryByRole('button', { name: 'Next item' })).toBeNull();
		await user.keyboard('{ArrowRight}');
		expect(screen.getByText('1 / 1')).toBeTruthy();
	});

	it('closes on a click beside the picture, but not on the picture', async () => {
		const { user } = await openFirst();
		const dialog = screen.getByRole('dialog');
		await user.click(within(dialog).getByAltText('Health matrix screenshot'));
		expect(screen.getByRole('dialog')).toBeTruthy();
		await user.click(dialog.querySelector('.ml-strip')!);
		expect(screen.queryByRole('dialog')).toBeNull();
	});

	it('returns focus to the picture last looked at', async () => {
		const { user } = await openFirst();
		await user.keyboard('{ArrowRight}');
		await user.click(screen.getByRole('button', { name: 'Close viewer' }));
		expect(document.activeElement).toBe(screen.getByRole('button', { name: /Theme tokens/ }));
	});

	it('closes when the current picture is removed, wherever it is in the list', async () => {
		const user = userEvent.setup();
		const third = { ...items[0], id: 'third', title: 'Third picture' };
		const { rerender } = render(Lightbox, { items: [...items, third] });
		await user.click(screen.getByRole('button', { name: /Theme tokens/ }));
		await rerender({ items: [items[0], third] });
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	});

	it('stays on the same picture when an earlier one is removed', async () => {
		const user = userEvent.setup();
		const { rerender } = render(Lightbox, { items });
		await user.click(screen.getByRole('button', { name: /Theme tokens/ }));
		await rerender({ items: [items[1]] });
		expect(screen.getByRole('dialog', { name: 'Theme tokens' })).toBeTruthy();
		expect(screen.getByText('1 / 1')).toBeTruthy();
	});

	it('plays videos in a video player, with captions', async () => {
		const user = userEvent.setup();
		render(Lightbox, {
			items: [{ id: 'v', title: 'Film', src: '/f.mp4', alt: 'A film', type: 'video', captions: '/f.vtt' }]
		});
		await user.click(screen.getByRole('button', { name: /Film/ }));
		const video = screen.getByRole('dialog').querySelector('video')!;
		expect(video.controls).toBe(true);
		expect(video.querySelector('track')?.getAttribute('src')).toBe('/f.vtt');
	});

	it('a held Enter doesn’t carry on into it, or out of it, and nothing else on the page changes', async () => {
		const { container } = render(Lightbox, { items });
		const box = container.querySelector('dialog')!;
		const [first, second] = [0, 1].map(() => document.body.appendChild(document.createElement('button')));
		// These give back false when something has stopped the key from working.
		const press = (where: Element) => fireEvent.keyDown(where, { key: 'Enter' });
		const hold = (where: Element) => fireEvent.keyDown(where, { key: 'Enter', repeat: true });
		await press(first);
		expect(await hold(box)).toBe(false);
		expect(await hold(second)).toBe(true);
		await press(box);
		expect(await hold(box)).toBe(true);
		expect(await hold(first)).toBe(false);
		first.remove();
		second.remove();
	});
});
