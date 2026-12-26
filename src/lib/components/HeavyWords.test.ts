import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import HeavyWords from './HeavyWords.svelte';

describe('HeavyWords', () => {
	it('is read out once, in whole words', () => {
		const { container } = render(HeavyWords, { text: 'A light lunch' });
		expect(container.querySelector('.tfe-heavy-spoken')!.textContent).toBe('A light lunch');
		const hidden = container.querySelector('[aria-hidden="true"]')!;
		expect(hidden.textContent!.trim()).toBe('A light lunch');
		expect(hidden.querySelectorAll('.tfe-heavy-letter')).toHaveLength(container.querySelectorAll('.tfe-heavy-letter').length);
	});

	it('keeps letters with their word, and each emoji whole', () => {
		const { container } = render(HeavyWords, { text: ' Hi  you 👨‍👩‍👧 ' });
		expect([...container.querySelectorAll('.tfe-heavy-word')].map((word) => word.textContent)).toEqual(['Hi', 'you', '👨‍👩‍👧']);
		expect(container.querySelectorAll('.tfe-heavy-letter')).toHaveLength(6);
	});

	it('keeps joined-up writing whole, so it can be read', () => {
		const { container } = render(HeavyWords, { text: 'مرحبا بالعالم tea' });
		expect([...container.querySelectorAll('.tfe-heavy-letter')].map((letter) => letter.textContent)).toEqual(['مرحبا', 'بالعالم', 't', 'e', 'a']);
	});

	it('copes with no text', () => {
		const { container } = render(HeavyWords, { text: '' });
		expect(container.querySelectorAll('.tfe-heavy-letter')).toHaveLength(0);
	});
});
