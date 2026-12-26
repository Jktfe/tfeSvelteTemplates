import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Typewriter from './Typewriter.svelte';

// These check how it rests. Typewriter.behaviour.test.ts checks the typing,
// and tests/typewriter.spec.ts checks it in real browsers.

const words = (container: HTMLElement) => [...container.querySelectorAll('.phrase')].map((phrase) => phrase.textContent);

describe('Typewriter at rest', () => {
	it('has every phrase on the page once, as ordinary text', () => {
		const { container } = render(Typewriter, { phrases: ['Hello', 'Nice to meet you'] });
		expect(words(container)).toEqual(['Hello', 'Nice to meet you']);
		expect(container.querySelector('[aria-hidden], [aria-label]')).toBeNull();
	});

	it('shows only the last phrase, so it can be read before JavaScript loads', () => {
		const { container } = render(Typewriter, { phrases: ['Hello', 'Goodbye'] });
		expect([...container.querySelectorAll('.untyped')].map((part) => part.textContent)).toEqual(['Hello', '']);
	});

	it('has no cursor', () => {
		const { container } = render(Typewriter, { phrases: ['Hello'] });
		expect(container.querySelector('.cursor')).toBeNull();
	});

	it('copes with no phrases, and with an empty one', () => {
		expect(words(render(Typewriter, { phrases: [] }).container)).toEqual([]);
		expect(words(render(Typewriter, { phrases: [''] }).container)).toEqual(['']);
	});
});
