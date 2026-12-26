import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import CommandK, { search } from './CommandK.svelte';
import Harness from './CommandKTestHarness.test.svelte';

// Focus, Escape, scrolling and colours are tested in real browsers: tests/commandk.spec.ts

describe('search', () => {
	const items = [
		{ label: 'Kanban', description: 'Move a card along a board' },
		{ label: 'StatCard' },
		{ label: 'Settings', keywords: 'preferences' },
		{ label: 'CardStack' }
	];
	const find = (typed: string) => search(items, typed).map(({ label }) => label);

	it('puts names that start with the word first, then names that contain it, then descriptions', () => {
		expect(find('card')).toEqual(['CardStack', 'StatCard', 'Kanban']);
	});

	it('takes words in any order, capitals and extra spaces', () => {
		expect(find('  STACK   card ')).toEqual(['CardStack']);
	});

	it('needs every word', () => {
		expect(find('card preferences')).toEqual([]);
	});

	it('finds hidden keywords', () => {
		expect(find('pref')).toEqual(['Settings']);
	});

	it('ignores accents, either way round', () => {
		expect(search([{ label: 'Café' }], 'cafe')).toHaveLength(1);
		expect(search([{ label: 'Cafe' }], 'café')).toHaveLength(1);
	});

	it('treats symbols as ordinary letters', () => {
		expect(search([{ label: 'C++ (fast)' }], '++ (')).toHaveLength(1);
		expect(find('.*')).toEqual([]);
	});
});

describe('CommandK', () => {
	it('takes a capital hotkey, and says when the list is empty', async () => {
		const { getByRole } = render(CommandK, { items: [], hotkey: 'J' });
		await fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
		expect(getByRole('status').textContent).toContain('There’s nothing here yet.');
	});

	async function openIt() {
		const action = vi.fn();
		const page = render(Harness, { action });
		await fireEvent.keyDown(window, { key: 'k', metaKey: true });
		return { ...page, action, input: page.getByRole('combobox') };
	}

	it('shows headings until someone types', async () => {
		const { getAllByRole, queryByText, input } = await openIt();
		expect(getAllByRole('group', { name: /Pages|Actions/ })).toHaveLength(2);
		await fireEvent.input(input, { target: { value: 'a' } });
		expect(queryByText('Pages')).toBeNull();
	});

	it('runs the highlighted action on Enter, and closes', async () => {
		const { action, input, queryByRole } = await openIt();
		await fireEvent.input(input, { target: { value: 'wave' } });
		await fireEvent.keyDown(input, { key: 'Enter' });
		expect(action).toHaveBeenCalledOnce();
		expect(queryByRole('dialog')).toBeNull();
	});

	it.each([{ isComposing: true }, { keyCode: 229 }])('ignores the Enter that finishes a word: %o', async (how) => {
		const { action, input } = await openIt();
		await fireEvent.input(input, { target: { value: 'wave' } });
		await fireEvent.keyDown(input, { key: 'Enter', ...how });
		expect(action).not.toHaveBeenCalled();
	});

	it('says when nothing is found', async () => {
		const { getByRole, input } = await openIt();
		await fireEvent.input(input, { target: { value: 'zebra' } });
		expect(getByRole('status').textContent).toContain('Nothing found for “zebra”');
		expect(input.hasAttribute('aria-activedescendant')).toBe(false);
		await fireEvent.keyDown(input, { key: 'Enter' });
		await fireEvent.keyDown(input, { key: 'ArrowDown' });
	});

	it('a held Enter doesn’t carry on into it, or out of it, and nothing else on the page changes', async () => {
		const { container } = render(CommandK, { items: [] });
		const box = container.querySelector('dialog')!;
		const [first, second] = [0, 1].map(() => document.body.appendChild(document.createElement('button')));
		// These give back false when something has stopped the key from working.
		const press = (where: Element) => fireEvent.keyDown(where, { key: 'Enter' });
		const hold = (where: Element) => fireEvent.keyDown(where, { key: 'Enter', repeat: true });
		await press(first);
		expect(await hold(box)).toBe(false);
		expect(await hold(second)).toBe(true);
		await press(box);
		expect(await hold(box)).toBe(true);
		expect(await hold(first)).toBe(false);
		first.remove();
		second.remove();
	});
});
