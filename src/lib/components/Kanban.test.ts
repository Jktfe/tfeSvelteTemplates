import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet, type Snippet } from 'svelte';
import { expect, it, vi } from 'vitest';
import Harness from './KanbanTestHarness.test.svelte';
import Kanban, { type KanbanColumn } from './Kanban.svelte';

// Focus, gliding, scrolling and dragging need a real browser: see tests/kanban.spec.ts.

type Task = { id: string; title: string };
const card = createRawSnippet((item: () => Task) => ({ render: () => `<b>${item().title}</b>` })) as unknown as Snippet<
	[{ id: string }, KanbanColumn<{ id: string }>]
>;

Element.prototype.scrollIntoView ??= () => {};
Element.prototype.getAnimations ??= () => [];
Element.prototype.animate ??= () => ({}) as Animation;

function setUp(limit?: number) {
	const columns = [
		{ id: 'burn', title: 'To burn', cards: [{ id: 'toast', title: 'Toast' }, { id: 'logs', title: 'Logs' }] },
		{ id: 'burnt', title: 'Burnt', limit, cards: [{ id: 'roof', title: 'Roof' }] }
	];
	const onChange = vi.fn();
	render(Kanban, { columns, card, onChange });
	const item = (title: string) => within(screen.getByText(title).closest('li')!);
	const ids = () => (onChange.mock.lastCall![0] as KanbanColumn<Task>[]).map((column) => column.cards.map((one) => one.id).join(' '));
	return { columns, onChange, item, ids };
}

it('names the board and its columns, and lists the cards in each', () => {
	setUp();
	expect(screen.getByRole('group', { name: 'Board' })).toBeInTheDocument();
	const column = within(screen.getByRole('region', { name: /To burn/ }));
	expect(column.getAllByRole('listitem')).toHaveLength(2);
});

it('moves a card down, tells you once, and leaves your own list alone', async () => {
	const { columns, onChange, item, ids } = setUp();
	await fireEvent.click(item('Toast').getByText('Down'));
	expect(onChange).toHaveBeenCalledTimes(1);
	expect(ids()).toEqual(['logs toast', 'roof']);
	expect(columns[0].cards[0].id).toBe('toast');
	expect(screen.getByRole('status')).toHaveTextContent('To burn, 2 of 2');
});

it('moves a card to another column', async () => {
	const { item, ids } = setUp();
	await fireEvent.click(item('Logs').getByText('Burnt'));
	expect(ids()).toEqual(['toast', 'roof logs']);
});

it('stays put at the top, the bottom and the edges', async () => {
	const { onChange, item } = setUp();
	await fireEvent.click(item('Toast').getByText('Up'));
	await fireEvent.click(item('Logs').getByText('Down'));
	await fireEvent.keyDown(item('Toast').getByText('Move'), { key: 'ArrowLeft' });
	expect(onChange).not.toHaveBeenCalled();
});

it('lets onChange throw the card away, and keeps the keyboard on the board', async () => {
	render(Harness);
	const toast = within(screen.getByText('toast').closest('li')!);
	await fireEvent.click(toast.getByText('Bin'));
	expect(screen.queryByText('toast')).toBeNull();
	await waitFor(() => expect(screen.getByRole('group', { name: 'Board' })).toHaveFocus());
});

it('lets onChange add a card', async () => {
	render(Harness);
	const toast = within(screen.getByText('toast').closest('li')!);
	await fireEvent.click(toast.getByText('Done'));
	expect(screen.getByText('cake')).toBeInTheDocument();
	await waitFor(() => expect(document.activeElement).toHaveTextContent('Move'));
});

it('leaves Alt, Ctrl and Cmd with an arrow to the browser', async () => {
	const { onChange, item } = setUp();
	for (const held of ['altKey', 'ctrlKey', 'metaKey']) {
		const wentThrough = await fireEvent.keyDown(item('Toast').getByText('Move'), { key: 'ArrowRight', [held]: true });
		expect(wentThrough).toBe(true);
	}
	expect(onChange).not.toHaveBeenCalled();
});

it('keeps cards out of a full column, but lets them leave it', async () => {
	const { onChange, item, ids } = setUp(1);
	await fireEvent.click(item('Toast').getByText('Burnt (full)'));
	await fireEvent.keyDown(item('Toast').getByText('Move'), { key: 'ArrowRight' });
	expect(onChange).not.toHaveBeenCalled();
	expect(screen.getByRole('status')).toHaveTextContent('Burnt is full');
	await fireEvent.click(item('Roof').getByText('To burn'));
	expect(ids()).toEqual(['roof toast logs', '']);
});
