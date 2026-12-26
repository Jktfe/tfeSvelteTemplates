import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import WordDrop, { type WordDropProps } from './WordDrop.svelte';

const show = (props: WordDropProps) => render(WordDrop, props).container;
const pieces = (root: HTMLElement) => [...root.querySelectorAll('.piece')].map((piece) => piece.textContent);
const places = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.piece')].map((piece) => Number(piece.style.getPropertyValue('--place')));

describe('WordDrop', () => {
	it('drops one word after another', () => {
		const root = show({ text: 'Mind the step' });
		expect(pieces(root)).toEqual(['Mind', 'the', 'step']);
		expect(places(root)).toEqual([0, 1, 2]);
	});

	it('drops letters in one long queue, kept together in their words', () => {
		const root = show({ text: 'Oh no', letters: true });
		expect(pieces(root)).toEqual(['O', 'h', 'n', 'o']);
		expect(places(root)).toEqual([0, 1, 2, 3]);
		expect(root.querySelectorAll('.word')).toHaveLength(2);
	});

	it('gives screen readers the plain words, once', () => {
		const root = show({ text: 'Mind the step', letters: true });
		expect(root.querySelector('.plain')).toHaveTextContent('Mind the step');
		expect(root.querySelector('.falling')).toHaveAttribute('aria-hidden', 'true');
	});

	it('keeps emoji and accents whole', () => {
		expect(pieces(show({ text: '👩‍👩‍👧é', letters: true }))).toEqual(['👩‍👩‍👧', 'é']);
	});

	it('ignores extra spaces, and copes with nothing at all', () => {
		expect(pieces(show({ text: '  Mind \n the  ' }))).toEqual(['Mind', 'the']);
		expect(pieces(show({ text: '', letters: true }))).toEqual([]);
	});

	it('draws every word afresh when the text changes, so they drop again', async () => {
		const { container, rerender } = render(WordDrop, { text: 'Mind the step' });
		const before = container.querySelector('.piece');
		await rerender({ text: 'Mind the gap' });
		expect(pieces(container)).toEqual(['Mind', 'the', 'gap']);
		expect(container.querySelector('.piece')).not.toBe(before);
	});
});
