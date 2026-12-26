import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import ReadingTOC from './ReadingTOC.svelte';

// Scrolling, the sliding highlight and the drawer are tested in real browsers: tests/reading-toc.spec.ts

function article(html: string) {
	const main = document.createElement('main');
	main.innerHTML = html;
	document.body.append(main);
	return main;
}

const links = () => screen.queryAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]);

describe('ReadingTOC', () => {
	afterEach(() => {
		cleanup();
		document.body.replaceChildren();
		vi.restoreAllMocks();
		Reflect.deleteProperty(document, 'fonts');
		location.hash = '';
	});

	it('lists the headings in order, and keeps ids they already have', async () => {
		article('<h1>Title</h1><h2 id="start">Begin</h2><h3>Next step</h3><h5>Too small</h5>');
		render(ReadingTOC);
		await waitFor(() => expect(links()).toEqual([['Begin', '#start'], ['Next step', '#next-step']]));
	});

	it('gives headings with the same words different ids', async () => {
		article('<h2>Notes</h2><h2>Notes</h2><p id="notes-3"></p><h2>Notes</h2>');
		render(ReadingTOC);
		await waitFor(() => expect(links().map(([, href]) => href)).toEqual(['#notes', '#notes-2', '#notes-4']));
	});

	it('makes readable ids in any language, and copes with symbols', async () => {
		article('<h2>Über uns!</h2><h2>はじめに</h2><h2>???</h2>');
		render(ReadingTOC);
		await waitFor(() => expect(links().map(([, href]) => href)).toEqual(['#über-uns', '#はじめに', '#section']));
	});

	it('skips empty headings, and shows nothing if there are none', async () => {
		const main = article('<h2> </h2>');
		render(ReadingTOC);
		await waitFor(() => expect(screen.queryByRole('navigation')).toBeNull());
		main.insertAdjacentHTML('beforeend', '<h2>Hello</h2>');
		await waitFor(() => expect(links()).toEqual([['Hello', '#hello']]));
	});

	it('notices headings that are renamed or removed', async () => {
		const main = article('<h2>One</h2><h2>Two</h2>');
		render(ReadingTOC);
		await waitFor(() => expect(links()).toHaveLength(2));
		main.querySelector('h2')!.firstChild!.nodeValue = 'Uno';
		main.querySelectorAll('h2')[1].remove();
		await waitFor(() => expect(links()).toEqual([['Uno', '#one']]));
	});

	it('follows a heading whose id changes', async () => {
		const main = article('<h2 id="next">Next</h2>');
		render(ReadingTOC);
		await waitFor(() => expect(links()).toEqual([['Next', '#next']]));
		main.querySelector('h2')!.id = 'renamed';
		await waitFor(() => expect(links()).toEqual([['Next', '#renamed']]));
	});

	it('makes room for the row before it opens a shared link', async () => {
		article('<h2>First</h2><h2>Shared</h2>');
		location.hash = '#shared';
		Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true });
		const margins: string[] = [];
		vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
			margins.push((this as HTMLElement).style.scrollMarginTop);
		});
		render(ReadingTOC, { variant: 'top' });
		await waitFor(() => expect(margins).toEqual(['8px'])); // the row has no height here, only its gap
	});

	it('uses your own list when you give one', () => {
		article('<h2>Ignored</h2>');
		render(ReadingTOC, { headings: [{ id: 'mine', text: 'Mine', level: 2 }], title: 'Contents' });
		expect(links()).toEqual([['Mine', '#mine']]);
		expect(screen.getByRole('navigation', { name: 'Contents' })).toBeTruthy();
	});
});
