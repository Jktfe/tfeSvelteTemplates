import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { beforeAll, describe, expect, it } from 'vitest';
import PathMarquee from './PathMarquee.svelte';

const children = createRawSnippet<[string]>((item) => ({ render: () => `<b>${item()}</b>` }));
const show = (props = {}) =>
	render(PathMarquee<string>, { items: ['a', 'b'], children, path: 'M 0 0 H 100', ...props }).container;

describe('PathMarquee', () => {
	// The test DOM has no animations. tests/path-marquee.spec.ts checks the movement.
	beforeAll(() => {
		Element.prototype.getAnimations ??= () => [];
	});

	it('repeats the list, but only the first copy can be read or reached', () => {
		const items = [...show().querySelectorAll('li')];
		expect(items.map((li) => li.textContent?.trim())).toEqual(['a', 'b', 'a', 'b', 'a', 'b']);
		expect(items.map((li) => li.getAttribute('aria-hidden'))).toEqual([null, null, 'true', 'true', 'true', 'true']);
	});

	it('spaces items evenly along the trip', () => {
		const items = [...show({ repeat: 2, duration: 8 }).querySelectorAll('li')];
		expect(items.map((li) => parseFloat(li.style.animationDelay))).toEqual([0, -2, -4, -6]);
	});

	it('shows the list at least once', () => {
		expect(show({ repeat: 0 }).querySelectorAll('li')).toHaveLength(2);
	});

	it('copes with an empty list', () => {
		expect(show({ items: [] }).querySelectorAll('li')).toHaveLength(0);
	});

	it('names the group, and draws the line only when asked', () => {
		const container = show({ label: 'Paintings' });
		expect(screen.getByRole('group', { name: 'Paintings' })).toBeTruthy();
		expect(container.querySelector('svg')).toBeNull();
		expect(show({ showPath: true }).querySelector('svg path')?.getAttribute('d')).toBe('M 0 0 H 100');
	});

	it('lets Tab reach an item that is added later', async () => {
		const links = createRawSnippet<[string]>((item) => ({ render: () => `<a href="/${item()}">${item()}</a>` }));
		const { container, rerender } = render(PathMarquee<string>, { items: ['a', 'b'], children: links, path: 'M 0 0 H 100', repeat: 2 });
		await rerender({ items: ['a', 'b', 'c'] });
		const tabStops = [...container.querySelectorAll('a')].map((link) => link.tabIndex);
		expect(tabStops).toEqual([0, 0, 0, -1, -1, -1]);
	});
});
