import { fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Harness from './FlipCardTestHarness.test.svelte';

// Turning, Tab and screen readers are tested in real browsers: tests/flipcard.spec.ts

describe('FlipCard', () => {
	afterEach(() => vi.restoreAllMocks());

	const showing = (container: HTMLElement) => container.querySelector('output')!.textContent;

	it('turns over when the card or its button is pressed, and tells its parent', async () => {
		const { container, getByText, getByRole } = render(Harness);
		await fireEvent.click(getByText('Question'));
		expect(showing(container)).toBe('true');
		const button = getByRole('button', { name: 'Turn over' });
		expect(button.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(button);
		expect(showing(container)).toBe('false');
	});

	it('leaves links alone', async () => {
		const { container, getByText } = render(Harness);
		await fireEvent.click(getByText('Hint'));
		expect(showing(container)).toBe('false');
	});

	it('stays put while words are selected, but its button still works', async () => {
		vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'Question' } as Selection);
		const { container, getByText, getByRole } = render(Harness);
		await fireEvent.click(getByText('Question'));
		expect(showing(container)).toBe('false');
		await fireEvent.click(getByRole('button'));
		expect(showing(container)).toBe('true');
	});
});
