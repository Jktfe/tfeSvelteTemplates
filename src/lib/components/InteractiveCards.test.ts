import { render, screen, fireEvent, within } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { tick } from 'svelte';
import InteractiveCards from './InteractiveCards.svelte';

const print = { title: 'The last train', image: '/train.jpg' };
const projects = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map((title) => ({ title, image: `/${title}.jpg`, artist: 'Kit' }));

describe('InteractiveCards', () => {
	let intersect: (visible: boolean) => void;
	const disconnect = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('IntersectionObserver', class {
			constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
				intersect = visible => callback([{ isIntersecting: visible }]);
			}
			observe() { intersect(true); }
			disconnect = disconnect;
		});
		vi.stubGlobal('ResizeObserver', class {
			observe() {}
			unobserve() {}
			disconnect = disconnect;
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('labels one button per picture it is given', () => {
		render(InteractiveCards, { props: { projects } });
		const gallery = screen.getByRole('region', { name: 'Picture gallery' });
		expect(within(gallery).getAllByRole('button')).toHaveLength(7);
		for (const project of projects) {
			const card = within(gallery).getByRole('button', { name: 'View ' + project.title + ' by Kit' });
			expect(card.querySelector('img')).toHaveAttribute('src', project.image);
		}
	});

	it('shows a titled tile for a picture with no image yet', () => {
		const { container } = render(InteractiveCards, { props: { projects: [{ title: 'Toast' }] } });
		expect(container.querySelector('.fallback')).toHaveTextContent('Toast');
		expect(container.querySelector('img')).toBeNull();
	});

	it('supports repeated titles with no artist or id', () => {
		render(InteractiveCards, { props: { projects: [print, { ...print, image: '/another.jpg' }] } });
		expect(screen.getAllByRole('button', { name: 'View The last train' })).toHaveLength(2);
	});

	it('shows an empty state without a tall scroll track', async () => {
		const { container, rerender } = render(InteractiveCards, { props: { projects } });
		await rerender({ projects: [] });
		expect(screen.getByText('No pictures to show.')).toBeVisible();
		expect((container.querySelector('.track') as HTMLElement).style.height).toBe('');
	});

	it('retries an image when the URL changes', async () => {
		const { container, rerender } = render(InteractiveCards, { props: { projects: [print] } });
		await fireEvent.error(container.querySelector('img')!);
		expect(container.querySelector('.fallback')).toHaveTextContent(print.title);
		await rerender({ projects: [{ ...print, image: '/new.jpg' }] });
		expect(container.querySelector('img')).toHaveAttribute('src', '/new.jpg');
	});

	it('opens the chosen picture and reports the original selection', async () => {
		const onSelect = vi.fn();
		const { container } = render(InteractiveCards, { props: { projects: [print], onSelect } });
		const dialog = container.querySelector('dialog')!;
		dialog.showModal = vi.fn();
		await fireEvent.click(screen.getByRole('button', { name: 'View The last train' }));
		await tick();
		expect(dialog.showModal).toHaveBeenCalledOnce();
		expect(dialog.querySelector('h2')).toHaveTextContent(print.title);
		expect(onSelect).toHaveBeenCalledWith(print);
		await fireEvent(dialog, new Event('close'));
		expect(dialog.querySelector('img')).toBeNull();
	});

	it('ignores scroll while out of view and disconnects both observers', () => {
		const { container, unmount } = render(InteractiveCards, { props: { projects } });
		const track = container.querySelector('.track')!;
		const read = vi.spyOn(track, 'getBoundingClientRect');
		Object.defineProperty(track, 'offsetHeight', { value: 1500 });
		intersect(true);
		expect(read).toHaveBeenCalled();
		read.mockClear();
		intersect(false);
		window.dispatchEvent(new Event('scroll'));
		expect(read).not.toHaveBeenCalled();
		disconnect.mockClear();
		unmount();
		expect(disconnect.mock.calls.length).toBeGreaterThanOrEqual(2);
	});
});
