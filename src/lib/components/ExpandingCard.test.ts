import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import ExpandingCard from './ExpandingCard.svelte';

// Which way the card unfolds, and the keyboard, are tested in real browsers:
// see tests/expanding-card.spec.ts.

const card = {
	imageSrc: '/forest.webp',
	heading: 'Forest path',
	compactText: 'Go early',
	expandedText: 'The light is best at dawn.'
};

function show(props = {}) {
	const { container } = render(ExpandingCard, { props: { ...card, ...props } });
	return container.querySelector('details')!;
}

describe('ExpandingCard', () => {
	it('puts the heading and short text on the front, and the rest inside', () => {
		const details = show();
		const front = details.querySelector('summary')!;
		expect(front).toHaveTextContent('Forest path');
		expect(front).toHaveTextContent('Go early');
		expect(front).not.toHaveTextContent('The light is best at dawn.');
		expect(details).toHaveTextContent('The light is best at dawn.');
	});

	it('starts closed unless told otherwise', () => {
		expect(show().open).toBe(false);
		expect(show({ open: true }).open).toBe(true);
	});

	it('opens when the front is clicked', async () => {
		const details = show();
		await fireEvent.click(details.querySelector('summary')!);
		expect(details.open).toBe(true);
	});

	it('treats the picture as decoration unless it is described', () => {
		show();
		expect(screen.queryByRole('img')).toBeNull();
		show({ imageAlt: 'Sun through tall trees' });
		expect(screen.getByRole('img')).toHaveAccessibleName('Sun through tall trees');
	});

	it('takes any CSS colour', () => {
		expect(show({ bgColor: 'rebeccapurple' }).style.getPropertyValue('--card')).toBe('rebeccapurple');
	});

	it('still understands the Tailwind class names in older saved cards', () => {
		expect(show({ bgColor: 'bg-blue-200' }).style.getPropertyValue('--card')).toBe('#bfdbfe');
	});
});
