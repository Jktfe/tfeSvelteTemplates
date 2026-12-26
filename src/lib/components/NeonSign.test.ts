import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import NeonSign from './NeonSign.svelte';

// The light and the stutter are tested in real browsers: tests/neon-sign.spec.ts

const show = (text: string) => {
	const { container } = render(NeonSign, { text });
	return {
		words: container.textContent!.trim(),
		dead: [...container.querySelectorAll('.dead')].map((letter) => letter.textContent),
		sign: container.querySelector('.neon')!
	};
};

describe('NeonSign', () => {
	it('puts out the letters in brackets, and hides the brackets', () => {
		const { words, dead } = show('F[r]esh p[la]nts');
		expect(words).toBe('Fresh plants');
		expect(dead).toEqual(['r', 'la']);
	});

	it('works when the first or the last letter is out', () => {
		expect(show('[C]hair').words).toBe('Chair');
		expect(show('Ope[n]').words).toBe('Open');
	});

	it('shows a bracket with no partner as it is', () => {
		expect(show('Open [late')).toMatchObject({ words: 'Open [late', dead: [] });
		expect(show('Open] late')).toMatchObject({ words: 'Open] late', dead: [] });
	});

	it('leaves the lit words whole, so emoji and joined-up scripts survive', () => {
		const { sign, words } = show('🌱 مفتوح');
		expect(words).toBe('🌱 مفتوح');
		expect(sign.children).toHaveLength(0);
	});

	it('tells screen readers the whole word, when a letter is out', () => {
		const { sign } = show('Fresh p[l]ants');
		expect(sign.getAttribute('role')).toBe('img');
		expect(sign.getAttribute('aria-label')).toBe('Fresh plants');
		expect(show('Open').sign.hasAttribute('role')).toBe(false);
	});

	it('is on unless you say so', async () => {
		const { container, rerender } = render(NeonSign, { text: 'Open' });
		expect(container.querySelector('.neon')!.classList).toContain('on');
		await rerender({ on: false });
		expect(container.querySelector('.neon')!.classList).not.toContain('on');
	});
});
