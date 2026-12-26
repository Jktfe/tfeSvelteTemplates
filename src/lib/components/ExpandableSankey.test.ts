import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ExpandableSankey, { type SankeyLink, type SankeyNode } from './ExpandableSankey.svelte';

const nodes: SankeyNode[] = [
	{ id: 'day', label: 'Day' },
	{ id: 'phone', label: 'Phone' },
	{ id: 'dogs', label: 'Dogs', parent: 'phone' },
	{ id: 'calls', label: 'Calls', parent: 'phone' },
	{ id: 'mum', label: 'Mum', parent: 'calls' },
	{ id: 'bank', label: 'Bank', parent: 'calls' },
	{ id: 'good', label: 'Good' },
	{ id: 'bad', label: 'Bad' }
];
const links: SankeyLink[] = [
	{ source: 'day', target: 'dogs', value: 30 },
	{ source: 'dogs', target: 'good', value: 30 },
	{ source: 'day', target: 'mum', value: 20 },
	{ source: 'mum', target: 'good', value: 20 },
	{ source: 'day', target: 'bank', value: 10 },
	{ source: 'bank', target: 'bad', value: 10 }
];

const show = (props: Partial<{ nodes: SankeyNode[]; links: SankeyLink[]; format: (value: number) => string }> = {}) =>
	render(ExpandableSankey, { nodes, links, label: 'My day', ...props });
/** Every box people can see, with its total, such as "Phone 60". */
const boxes = () => [...document.querySelectorAll('.words')].map((el) => el.textContent!.trim());
/** Every band, in words. */
const bands = () => [...document.querySelectorAll('title')].map((el) => el.textContent);
const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

afterEach(() => vi.restoreAllMocks());

describe('ExpandableSankey', () => {
	it('adds up what’s inside a closed box', () => {
		show();
		expect(boxes()).toEqual(['Day 60', 'Phone 60', 'Good 50', 'Bad 10']);
		expect(bands()).toEqual(['Day to Phone: 60', 'Phone to Good: 50', 'Phone to Bad: 10']);
	});

	it('opens and closes, one box inside another, and the totals always agree', async () => {
		show();
		await press(/^Phone/);
		expect(boxes()).toEqual(['Day 60', 'Phone 60', 'Dogs 30', 'Calls 30', 'Good 50', 'Bad 10']);
		expect(bands()).toContain('Phone to Calls: 30');
		expect(bands()).toContain('Calls to Bad: 10');
		await press(/^Calls/);
		expect(boxes()).toEqual(['Day 60', 'Phone 60', 'Dogs 30', 'Calls 30', 'Mum 20', 'Bank 10', 'Good 50', 'Bad 10']);
		expect(screen.getByRole('button', { name: /^Calls/ })).toHaveAttribute('aria-expanded', 'true');
		await press(/^Phone/);
		expect(boxes()).toEqual(['Day 60', 'Phone 60', 'Good 50', 'Bad 10']);
	});

	it('starts open if you say so', () => {
		show({ nodes: nodes.map((node) => (node.id === 'phone' ? { ...node, expanded: true } : node)) });
		expect(boxes()).toContain('Dogs 30');
		expect(screen.getByRole('button', { name: /^Phone/ })).toHaveAttribute('aria-expanded', 'true');
	});

	it('only makes a button of a box with something inside it', () => {
		show();
		expect(screen.getAllByRole('button')).toHaveLength(1);
	});

	it('says where each box went, for people who can’t see the bands', () => {
		show();
		const lists = screen.getAllByRole('list', { name: 'Where it went' });
		expect(lists.map((list) => list.textContent!.trim())).toEqual(['Phone 60', 'Good 50Bad 10']);
	});

	it('writes numbers your way', () => {
		show({ format: (value) => `£${value}` });
		expect(boxes()[0]).toBe('Day £60');
		expect(bands()[0]).toBe('Day to Phone: £60');
	});

	it('takes amounts for a box and for what’s inside it, as long as they lead on from each other', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		show({
			nodes: [{ id: 'coal', label: 'Coal' }, { id: 'a', label: 'A', parent: 'coal' }, { id: 'in', label: 'In' }, { id: 'out', label: 'Out' }],
			links: [
				{ source: 'in', target: 'coal', value: 8 },
				{ source: 'coal', target: 'a', value: 8 },
				{ source: 'a', target: 'out', value: 8 }
			]
		});
		expect(boxes()).toEqual(['Coal 8', 'In 8', 'Out 8']);
		expect(warn).not.toHaveBeenCalled();
	});

	it('warns you about an old total that would be counted twice', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		show({ links: [...links, { source: 'phone', target: 'good', value: 50 }] });
		expect(warn).toHaveBeenCalledOnce();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('"phone" to "good" may be counted twice'));
	});

	it('warns you when the two are inside different boxes at both ends', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const inner = [...nodes, { id: 'laughs', label: 'Laughs', parent: 'good' }];
		show({ nodes: inner, links: [{ source: 'phone', target: 'good', value: 5 }, { source: 'dogs', target: 'laughs', value: 5 }] });
		expect(warn).toHaveBeenCalledOnce();
	});

	it('copes with circles, missing boxes, noughts and nothing at all', () => {
		show({ links: [...links, { source: 'good', target: 'day', value: 5 }, { source: 'day', target: 'nowhere', value: 5 }, { source: 'day', target: 'bad', value: 0 }] });
		expect(document.body.innerHTML).not.toContain('NaN');
		show({ nodes: [], links: [] });
		show({ links: [] });
		expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/);
	});

	it('keeps the total of a group that nothing leads to', async () => {
		show({
			nodes: [{ id: 'coal', label: 'Coal' }, { id: 'a', label: 'Plant A', parent: 'coal' }, { id: 'b', label: 'Plant B', parent: 'coal' }, { id: 'homes', label: 'Homes' }],
			links: [{ source: 'a', target: 'homes', value: 6 }, { source: 'b', target: 'homes', value: 6 }]
		});
		expect(boxes()).toEqual(['Coal 12', 'Homes 12']);
		await press(/^Coal/);
		expect(boxes()).toEqual(['Coal 12', 'Plant A 6', 'Plant B 6', 'Homes 12']);
		expect(bands()).toEqual(['Coal to Plant A: 6', 'Plant A to Homes: 6', 'Coal to Plant B: 6', 'Plant B to Homes: 6']);
	});

	it('leaves out a link that goes back, says so, and leaves the rest where it was', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		show({
			nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id.toUpperCase() })),
			links: [
				{ source: 'a', target: 'b', value: 5 },
				{ source: 'b', target: 'c', value: 5 },
				{ source: 'c', target: 'a', value: 5 },
				{ source: 'c', target: 'd', value: 5 }
			]
		});
		expect(bands()).toEqual(['A to B: 5', 'B to C: 5', 'C to D: 5']);
		expect([...document.querySelectorAll<HTMLElement>('.box')].map((box) => parseFloat(box.style.getPropertyValue('--x')).toFixed())).toEqual(['0', '33', '67', '100']);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('"c" to "a" goes back'));
	});

	it('gives every box the same total open or closed, with groups at the start, in the middle and at the end', async () => {
		const group = (id: string) => [{ id, label: id.toUpperCase() }, { id: `${id}1`, label: `${id.toUpperCase()}1`, parent: id }, { id: `${id}2`, label: `${id.toUpperCase()}2`, parent: id }];
		show({
			nodes: [...group('s'), ...group('m'), ...group('e')],
			links: [
				{ source: 's1', target: 'm1', value: 4 },
				{ source: 's2', target: 'm2', value: 3 },
				{ source: 'm1', target: 'e1', value: 4 },
				{ source: 'm2', target: 'e2', value: 2 }, // One goes missing on the way.
				{ source: 's1', target: 'e2', value: 5 }
			]
		});
		const totals = { S: 12, M: 7, E: 11, S1: 9, S2: 3, M1: 4, M2: 3, E1: 4, E2: 7 };
		// Every mixture of open and closed: each step opens or closes one.
		for (const name of ['S', 'M', 'E', 'S', 'M', 'S', 'E']) {
			await press(new RegExp(`^${name} `));
			for (const box of boxes()) {
				const [label, total] = box.split(' ');
				expect(box).toBe(`${label} ${totals[label as keyof typeof totals]}`);
				expect(total).not.toBe('0');
			}
		}
		expect(boxes()).toHaveLength(5);
	});

	it('copes with boxes that are each inside the other, and one that’s inside itself', async () => {
		show({
			nodes: [{ id: 'c', label: 'C', parent: 'a' }, { id: 'a', label: 'A', parent: 'b' }, { id: 'b', label: 'B', parent: 'a' }, { id: 'me', label: 'Me', parent: 'me' }],
			links: [{ source: 'c', target: 'me', value: 5 }]
		});
		expect(boxes().join()).toContain('Me 5');
		for (const button of screen.getAllByRole('button')) await fireEvent.click(button);
		expect(boxes().join()).toContain('Me 5');
	});
});
