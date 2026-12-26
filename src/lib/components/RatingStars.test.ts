import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import RatingStars from './RatingStars.svelte';

const radios = (el: Element) => [...el.querySelectorAll<HTMLInputElement>('input[type="radio"]')];

describe('RatingStars', () => {
	it('is a named group of radio buttons, one for each star', () => {
		const { container } = render(RatingStars, { label: 'Rate the box' });
		expect(container.querySelector('fieldset legend')!.textContent).toBe('Rate the box');
		expect(radios(container).map((r) => r.getAttribute('aria-label'))).toEqual(['1 star', '2 stars', '3 stars', '4 stars', '5 stars']);
	});

	it('has as many stars as max', () => {
		const { container } = render(RatingStars, { max: 10 });
		expect(radios(container)).toHaveLength(10);
	});

	it('starts with the rating it was given, rounded to a whole star', () => {
		const { container } = render(RatingStars, { value: 3.6 });
		expect(radios(container).map((r) => r.checked)).toEqual([false, false, false, true, false]);
	});

	it('can be taken back, and the keyboard goes to the first star', async () => {
		const { container } = render(RatingStars, { value: 4 });
		const clear = container.querySelector('button')!;
		await fireEvent.click(clear);
		expect(radios(container).some((r) => r.checked)).toBe(false);
		expect(document.activeElement).toBe(radios(container)[0]);
	});

	it('hides Clear, without removing it, until there is a rating', async () => {
		const { container } = render(RatingStars);
		const clear = container.querySelector('button')!;
		expect(clear.classList.contains('unused')).toBe(true);
		await fireEvent.click(radios(container)[1]);
		expect(clear.classList.contains('unused')).toBe(false);
	});

	it('goes back to where it started when a form is reset', async () => {
		const form = document.body.appendChild(document.createElement('form'));
		render(RatingStars, { target: form, props: { value: 2, name: 'stars' } });
		await fireEvent.click(radios(form)[4]);
		expect(new FormData(form).get('stars')).toBe('5');
		form.reset();
		await new Promise((done) => setTimeout(done, 20));
		expect(new FormData(form).get('stars')).toBe('2');
		form.remove();
	});

	it.each([
		[4.333, 'Box: 4.3 out of 5'],
		[9, 'Box: 5 out of 5'],
		[-1, 'Box: 0 out of 5']
	])('reads a rating of %s as one picture', (value, words) => {
		const { container } = render(RatingStars, { value, readonly: true, label: 'Box' });
		expect(container.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe(words);
		expect(radios(container)).toHaveLength(0);
		expect(container.querySelector('button')).toBeNull();
	});
});
