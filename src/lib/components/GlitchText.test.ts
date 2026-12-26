import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import GlitchText from './GlitchText.svelte';

// The movement is tested in real browsers: tests/glitch-text.spec.ts

describe('GlitchText', () => {
	it('has the words on the page once, so copying and searching work', () => {
		const { container } = render(GlitchText, { text: 'Please stand by' });
		expect(container.textContent!.trim()).toBe('Please stand by');
	});

	it('changes both halves when the words change', async () => {
		const { container, rerender } = render(GlitchText, { text: 'Before' });
		await rerender({ text: 'After' });
		expect(container.textContent!.trim()).toBe('After');
		expect(container.querySelector('.glitch')!.getAttribute('data-text')).toBe('After');
	});

	it('adds nothing to the Tab order', () => {
		const { container } = render(GlitchText, { text: 'Hello' });
		expect(container.querySelectorAll('[tabindex], button, [role="button"]')).toHaveLength(0);
	});
});
