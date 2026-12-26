import { render, screen, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import Navbar, { type NavItem } from './Navbar.svelte';

const links: NavItem[] = [
	{ label: 'Shops', href: '/shops' },
	{
		label: 'The goose',
		links: [
			{ label: 'Report a goose', href: '/report' },
			{ label: 'Sightings', href: '/sightings' }
		]
	},
	{ label: 'Council', links: [{ label: 'Bins', href: '/bins' }] }
];
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));
const menu = () => document.querySelector('dialog')!;

// Opening, closing and what fits need a real browser. See tests/navbar.spec.ts.
describe('Navbar', () => {
	it('links the name to the home page', () => {
		render(Navbar, { name: 'Nether Wobbling', links, home: '/en' });
		expect(screen.getAllByText('Nether Wobbling')[0].closest('a')).toHaveAttribute('href', '/en');
	});

	it('puts every link in the menu, and only the plain ones in the bar', () => {
		render(Navbar, { name: 'Village', links });
		const bar = screen.getByLabelText('Main');
		expect(within(bar).getByText('Shops')).toHaveAttribute('href', '/shops');
		expect(within(bar).queryByText('Bins')).toBeNull();
		for (const label of ['Shops', 'Report a goose', 'Sightings', 'Bins']) expect(within(menu()).getByText(label)).toBeTruthy();
	});

	it('marks the current page and opens its group', () => {
		render(Navbar, { name: 'Village', links, current: '/report' });
		expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
		const [goose, council] = menu().querySelectorAll('details');
		expect(goose.open).toBe(true);
		expect(council.open).toBe(false);
	});

	it('moves the mark when the page changes', async () => {
		const { rerender } = render(Navbar, { name: 'Village', links, current: '/report' });
		await rerender({ current: '/bins' });
		expect(document.querySelector('[aria-current="page"]')).toHaveTextContent('Bins');
	});

	it('leaves out the bar’s own links when there are only groups', () => {
		render(Navbar, { name: 'Village', links: links.slice(1) });
		expect(screen.queryByLabelText('Main')).toBeNull();
		expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
	});

	it('has no menu button when there are no links', () => {
		render(Navbar, { name: 'Village', links: [] });
		expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
	});

	it('has room for a logo and your own buttons', () => {
		render(Navbar, { name: 'Village', links, logo: snippet('<i data-testid="logo"></i>'), children: snippet('<button>Help</button>') });
		expect(screen.getAllByTestId('logo').length).toBeGreaterThan(0);
		expect(screen.getByRole('button', { name: 'Help' })).toBeTruthy();
	});
});

it('omits empty groups and their menu trigger', () => {
	render(Navbar, { name: 'Village', links: [{ label: 'Empty', links: [] }] });
	expect(menu().querySelector('details')).toBeNull();
	expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
});

it('closes when the first current address arrives', async () => {
	const { rerender } = render(Navbar, { name: 'Village', links, current: '' });
	menu().showModal();
	await rerender({ current: '/shops' });
	expect(menu().open).toBe(false);
});

it('leaves an empty address unmarked until the app supplies a current page', () => {
	const { container } = render(Navbar, { name: 'Village', links: [
		{ label: 'Here', href: '' },
		{ label: 'More', links: [{ label: 'Here too', href: '' }] }
	] });
	expect(container.querySelector('[aria-current], details[open]')).toBeNull();
});
