import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import Card from './Card.svelte';

const html = (text: string) => createRawSnippet(() => ({ render: () => text }));

describe('Card', () => {
	it('puts the picture first, then the words, then the buttons', () => {
		const { container } = render(Card, {
			buttons: html('<button>I’ve seen it</button>'),
			picture: html('<img src="/dash.jpg" alt="A blur" />'),
			children: html('<h3><a href="/tortoise">Lost: one tortoise</a></h3>')
		});
		expect([...container.querySelectorAll('img, h3, button')].map((el) => el.tagName)).toEqual(['IMG', 'H3', 'BUTTON']);
	});

	it('leaves out what you leave out', () => {
		const { container } = render(Card, { children: html('<p>Just words</p>') });
		expect(container.querySelector('.tfe-card')!.children).toHaveLength(1);
	});
});
