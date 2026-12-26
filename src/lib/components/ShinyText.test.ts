import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import ShinyText from './ShinyText.svelte';

describe('ShinyText', () => {
	it('writes the words once, and gives the streak its own copy', () => {
		const { container } = render(ShinyText, { text: 'Freshly polished', seconds: 5 });
		expect(container.textContent).toBe('Freshly polished');
		const words = container.querySelector<HTMLElement>('.shiny')!;
		expect(words.dataset.text).toBe('Freshly polished');
		expect(words.style.getPropertyValue('--seconds')).toBe('5s');
	});
});
