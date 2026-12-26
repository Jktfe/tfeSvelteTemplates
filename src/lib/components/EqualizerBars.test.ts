import { render } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import EqualizerBars from './EqualizerBars.svelte';

// Listening to real music is tested in tests/equalizerbars.spec.ts.
test('it draws as many bars as you ask for, and hides them from screen readers', () => {
	const { container } = render(EqualizerBars, { bars: 5 });
	expect(container.querySelectorAll('.bars > span')).toHaveLength(5);
	expect(container.querySelector('.bars')).toHaveAttribute('aria-hidden', 'true');
});

test('it can stop dancing, and start again', async () => {
	const { container, rerender } = render(EqualizerBars);
	const dancing = () => !!container.querySelector('.dancing');
	expect(dancing()).toBe(true);
	await rerender({ paused: true });
	expect(dancing()).toBe(false);
	await rerender({ paused: false });
	expect(dancing()).toBe(true);
});

test('with a tune that is not playing, it stays still', () => {
	const { container } = render(EqualizerBars, { audio: document.createElement('audio') });
	expect(container.querySelector('.dancing')).toBeNull();
});
