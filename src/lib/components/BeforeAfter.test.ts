import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import BeforeAfter from './BeforeAfter.svelte';

// Dragging, scrolling and keys are tested in tests/beforeafter.spec.ts.
const pictures = { before: '/a.jpg', after: '/b.jpg', beforeAlt: 'A messy room', afterAlt: 'A tidy room' };

test('it shows both pictures, with their descriptions and labels', () => {
	render(BeforeAfter, pictures);
	expect(screen.getByAltText('A messy room')).toHaveAttribute('src', '/a.jpg');
	expect(screen.getByAltText('A tidy room')).toHaveAttribute('src', '/b.jpg');
	expect(screen.getByText('Before')).toBeInTheDocument();
	expect(screen.getByText('After')).toBeInTheDocument();
});

test('the slider starts where you ask, and says what it does', () => {
	render(BeforeAfter, { ...pictures, position: 25, beforeLabel: 'Monday', afterLabel: 'Friday' });
	const slider = screen.getByRole('slider', { name: 'Slide between Monday and Friday' });
	expect(slider).toHaveValue('25');
	expect(slider).toHaveAttribute('aria-valuetext', '25%');
});

test('the line moves when position changes', async () => {
	const { container, rerender } = render(BeforeAfter, pictures);
	const frame = container.querySelector<HTMLElement>('.before-after')!;
	expect(frame.style.getPropertyValue('--line')).toBe('50%');
	await rerender({ position: 80 });
	expect(frame.style.getPropertyValue('--line')).toBe('80%');
});
