import { createRawSnippet } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import Accordion from './Accordion.svelte';

// Closing the others, the slide and the keyboard are the browser's job: see tests/accordion.spec.ts.

const items = [
	{ id: 'a', title: 'Is it lonely?', content: 'Not since the seagull.' },
	{ id: 'b', title: 'What’s for lunch?', content: 'Ask the seagull.' }
];
const all = (container: HTMLElement) => [...container.querySelectorAll('details')];
const opened = (container: HTMLElement) => all(container).map((d) => d.open);

it('starts closed, with a heading for each question', () => {
	const { container } = render(Accordion, { items });
	expect(opened(container)).toEqual([false, false]);
	expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Is it lonely?', 'What’s for lunch?']);
	expect(all(container)[0]).toHaveTextContent('Not since the seagull.');
});

it('shares a name in one accordion, but not with the next one, and not at all with multiple', () => {
	const names = [{}, {}, { multiple: true }].map((more) => all(render(Accordion, { items, ...more }).container).map((d) => d.getAttribute('name')));
	expect(names[0][0]).toBeTruthy();
	expect(names[0][1]).toBe(names[0][0]);
	expect(names[1][0]).not.toBe(names[0][0]);
	expect(names[2]).toEqual([null, null]);
});

it('opens the first that asks, or all of them with multiple', () => {
	const both = items.map((item) => ({ ...item, open: true }));
	expect(opened(render(Accordion, { items: both }).container)).toEqual([true, false]);
	expect(opened(render(Accordion, { items: both, multiple: true }).container)).toEqual([true, true]);
});

it('leaves what people have opened and closed alone when the items change', async () => {
	const { container, rerender } = render(Accordion, { items: [{ ...items[0], open: true }, items[1]], multiple: true });
	const [a, b] = all(container);
	a.open = false;
	b.open = true;
	await rerender({ items: [{ ...items[0], open: true, content: 'New' }, { ...items[1] }, { id: 'c', title: 'New one' }] });
	expect(a).toHaveTextContent('New');
	expect(opened(container)).toEqual([false, true, false]);
});

it('lets you draw the answers', () => {
	const answer = createRawSnippet((item: () => { id: string }) => ({ render: () => `<a href="/${item().id}">More</a>` }));
	const { container } = render(Accordion, { items, answer });
	expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/a', '/b']);
	expect(container).not.toHaveTextContent('Not since the seagull.');
});

it('opens for a box that stops a form being sent', async () => {
	const answer = createRawSnippet((item: () => { id: string }) => ({ render: () => `<input required aria-label="${item().id}">` }));
	const { container } = render(Accordion, { items, answer });
	const [, b] = container.querySelectorAll('input');
	await fireEvent(b, new Event('invalid'));
	expect(opened(container)).toEqual([false, true]);
});
