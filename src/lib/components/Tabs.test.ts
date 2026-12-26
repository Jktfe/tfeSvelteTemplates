import { createRawSnippet } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import Tabs from './Tabs.svelte';

// The line, the browser's search and right to left need a real browser: see tests/tabs.spec.ts.

const tabs = [
	{ id: 'dog', label: 'The dog' },
	{ id: 'my toddler', label: 'The toddler' },
	{ id: 'crumbs', label: 'The crumbs' }
];
const panel = createRawSnippet((id: () => string) => ({ render: () => `<p>What ${id()} said</p>` }));
const chosen = () => screen.getByRole('tab', { selected: true });

it('joins each tab to its own panel, even if an id has a space in it', () => {
	const { container } = render(Tabs, { tabs, panel, label: 'Biscuit' });
	expect(screen.getByRole('tablist')).toHaveAccessibleName('Biscuit');
	for (const tab of screen.getAllByRole('tab')) {
		const below = container.querySelector(`[id="${tab.getAttribute('aria-controls')}"]`)!;
		expect(below).toHaveTextContent(`What ${tabs.find((t) => t.label === tab.textContent?.trim())!.id} said`);
		expect(tab.getAttribute('aria-controls')).not.toContain(' ');
	}
});

it('has one named panel, as the hidden ones have nothing to say', () => {
	render(Tabs, { tabs, panel });
	expect(screen.getByRole('tabpanel')).toHaveAccessibleName('The dog');
});

it('shows the first one if you haven’t chosen, or there’s no such tab', async () => {
	const { rerender } = render(Tabs, { tabs, panel });
	expect(chosen()).toHaveTextContent('The dog');
	await rerender({ active: 'cat' });
	expect(chosen()).toHaveTextContent('The dog');
	await rerender({ active: 'crumbs' });
	expect(chosen()).toHaveTextContent('The crumbs');
});

it('goes back to the first one if the one that’s showing is taken away', async () => {
	const { rerender } = render(Tabs, { tabs, panel, active: 'crumbs' });
	await rerender({ tabs: tabs.slice(0, 2) });
	expect(chosen()).toHaveTextContent('The dog');
});

it('shows only the one you press, and lets the browser’s search into the rest', async () => {
	const { container } = render(Tabs, { tabs, panel });
	await userEvent.click(screen.getByRole('tab', { name: 'The toddler' }));
	expect([...container.querySelectorAll('.panel')].map((el) => el.getAttribute('hidden'))).toEqual(['until-found', null, 'until-found']);
});

it('leaves Alt, Ctrl and ⌘ with an arrow to the browser', async () => {
	render(Tabs, { tabs, panel });
	for (const held of ['altKey', 'ctrlKey', 'metaKey']) {
		expect(await fireEvent.keyDown(chosen(), { key: 'ArrowRight', [held]: true })).toBe(true);
	}
	expect(chosen()).toHaveTextContent('The dog');
});

it('says when it goes down the side', () => {
	render(Tabs, { tabs, panel, vertical: true });
	expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
});

it('is fine with no tabs at all', () => {
	render(Tabs, { tabs: [], panel });
	expect(screen.queryByRole('tab')).toBeNull();
});
