import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LinkImageHover from './LinkImageHover.svelte';

// Where the picture appears, and what a tap does, is tested in real browsers:
// see tests/link-image-hover.spec.ts.

const tokyo = { href: '/tokyo', text: 'Tokyo', imageSrc: '/tokyo.webp' };

function show(props = {}) {
	const { container, rerender } = render(LinkImageHover, { props: { ...tokyo, ...props } });
	return {
		link: screen.getByRole('link'),
		preview: container.querySelector('.preview')!,
		img: container.querySelector('img')!,
		rerender
	};
}

const point = (link: HTMLElement, pointerType: string) =>
	fireEvent(link, new PointerEvent('pointerenter', { pointerType }));

describe('LinkImageHover', () => {
	it('is an ordinary link that opens in the same tab', () => {
		const { link } = show();
		expect(link).toHaveAttribute('href', '/tokyo');
		expect(link).toHaveAccessibleName('Tokyo');
		expect(link).not.toHaveAttribute('target');
		expect(link).not.toHaveAttribute('rel');
	});

	it('keeps the other page away from this one when it opens a new tab', () => {
		expect(show({ target: '_blank' }).link).toHaveAttribute('rel', 'noopener');
	});

	it('shows the picture for a mouse, and Escape puts it away', async () => {
		const { link, preview } = show();
		await point(link, 'mouse');
		expect(preview).toHaveClass('open');
		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(preview).not.toHaveClass('open');
	});

	it('does not show the picture for a finger', async () => {
		const { link, preview } = show();
		await point(link, 'touch');
		expect(preview).not.toHaveClass('open');
	});

	it('stays away if the picture is broken, and tries again with a new one', async () => {
		const { link, preview, img, rerender } = show();
		await point(link, 'mouse');
		await fireEvent.error(img);
		expect(preview).not.toHaveClass('open');
		await rerender({ imageSrc: '/tokyo-2.webp' });
		expect(preview).toHaveClass('open');
	});

	it('describes the picture only when there is something to say', () => {
		const { link, preview } = show({ imageAlt: 'Neon signs at night' });
		expect(link).toHaveAttribute('aria-describedby', preview.id);
	});

	it('leaves out the description when there is none', () => {
		expect(show().link).not.toHaveAttribute('aria-describedby');
	});

	it('takes its size from imageSize', () => {
		expect((show({ imageSize: '20rem' }).preview as HTMLElement).style.getPropertyValue('--size')).toBe('20rem');
	});
});
