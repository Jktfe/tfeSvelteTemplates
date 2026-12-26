import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import ProgressBar, { type ProgressBarProps } from './ProgressBar.svelte';

function setup(props: Partial<ProgressBarProps> = {}) {
	const { container, rerender } = render(ProgressBar, { label: 'Uploading', value: 42, ...props });
	const bar = () => screen.getByRole('progressbar', { name: 'Uploading' }) as HTMLProgressElement;
	return { bar, rerender, words: () => container.querySelector('span')!.textContent };
}

describe('ProgressBar', () => {
	it.each([
		[0, 100, '0%'],
		[0.3, 100, '1%'],
		[42, 100, '42%'],
		[99.6, 100, '99%'],
		[100, 100, '100%'],
		[0.29, 1, '29%'],
		[150, 100, '100%'],
		[-25, 100, '0%']
	])('says how much is done: %d of %d is %s', (value, max, says) => {
		const { bar, words } = setup({ value, max });
		expect(words()).toBe(says);
		expect(bar().getAttribute('aria-valuetext')).toBe(says);
	});

	it('uses your words, and never goes past the end', () => {
		const { bar, words } = setup({ value: 13, max: 12, format: (done, all) => `${done} of ${all} pieces` });
		expect(words()).toBe('12 of 12 pieces');
		expect(bar().getAttribute('aria-valuetext')).toBe('12 of 12 pieces');
		expect(bar().value).toBe(1);
	});

	it.each([
		['null', null, 100],
		['not a number', NaN, 100],
		['0 of 0', 0, 0],
		['500 of 0, as in an upload of unknown size', 500, 0],
		['missing', undefined, 100]
	])('says nothing if it doesn’t know: %s', (_, value, max) => {
		const { bar, words } = setup({ value: value as null, max });
		expect(bar().hasAttribute('value')).toBe(false);
		expect(bar().hasAttribute('aria-valuetext')).toBe(false);
		expect(words()).toBe('');
	});

	it('can find out, lose track, and find out again', async () => {
		const { bar, rerender } = setup({ value: null });
		await rerender({ value: 50 });
		expect(bar().value).toBe(0.5);
		await rerender({ value: null });
		expect(bar().hasAttribute('value')).toBe(false);
		await rerender({ value: 20 });
		expect(bar().value).toBe(0.2);
	});
});
