/**
 * Sidebar: links, groups, folding and the phone menu.
 * Sizes, scrolling, taps and life without JavaScript need a real browser, so
 * they are tested in tests/sidebar.spec.ts.
 */

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { NavItem } from './Navbar.svelte';
import Sidebar, { type SidebarItem } from './Sidebar.svelte';

const links = [
	{ label: 'Home', href: '/', icon: '🏠' },
	{ label: 'Reports', href: '/reports' },
	{
		label: 'Settings',
		icon: '⚙️',
		links: [
			{ label: 'Profile', href: '/profile' },
			{ label: 'Billing', href: '/billing' }
		]
	}
];

const rail = (container: HTMLElement) => container.querySelector('.rail')!;
const group = (container: HTMLElement) => rail(container).querySelector('details')!;
const menu = (container: HTMLElement) => container.querySelector('dialog')!;

describe('Sidebar', () => {
	it('marks only the current page', () => {
		const { container } = render(Sidebar, { links, activeHref: '/reports', title: 'Primary' });
		expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy();
		const current = rail(container).querySelectorAll('[aria-current="page"]');
		expect([...current].map((link) => link.getAttribute('href'))).toEqual(['/reports']);
	});

	it('opens the group around the current page, and follows it', async () => {
		const { container, rerender } = render(Sidebar, { links, activeHref: '/' });
		expect(group(container).open).toBe(false);
		await rerender({ activeHref: '/billing' });
		expect(group(container).open).toBe(true);
	});

	it('does not treat a group as the current page', () => {
		const { container } = render(Sidebar, { links: [{ label: 'Soon', links: [{ label: 'Report', href: '/report' }] }] });
		expect(container.querySelector('[aria-current]')).toBeNull();
	});

	it('folds and unfolds, keeping every name', async () => {
		const { container } = render(Sidebar, { links });
		await fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
		expect(rail(container).classList).toContain('collapsed');
		expect(rail(container).textContent).toContain('Reports');
		await fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
		expect(rail(container).classList).not.toContain('collapsed');
	});

	it('shows the first letter when there is no icon', () => {
		const { container } = render(Sidebar, { links });
		expect(rail(container).querySelector('.initial')?.textContent).toBe('R');
	});

	it('opens a folded group by unfolding at it', async () => {
		const { container } = render(Sidebar, { links, collapsed: true });
		await fireEvent.click(rail(container).querySelector('summary')!);
		expect(rail(container).classList).not.toContain('collapsed');
		expect(group(container).open).toBe(true);
	});

	it('has its phone menu links on the page before it is opened, for life without JavaScript', () => {
		const { container } = render(Sidebar, { links, title: 'Primary' });
		expect(menu(container).querySelector('a[href="/reports"]')).toBeTruthy();
		const button = screen.getByRole('button', { name: 'Open Primary' });
		expect(button.getAttribute('command')).toBe('show-modal');
		expect(button.getAttribute('commandfor')).toBe(menu(container).id);
	});

	it('closes the phone menu when a link is chosen or the page changes', async () => {
		const { container, rerender } = render(Sidebar, { links, activeHref: '/', title: 'Primary' });
		const open = screen.getByRole('button', { name: 'Open Primary' });
		await fireEvent.click(open);
		expect(menu(container).open).toBe(true);
		await fireEvent.click(menu(container).querySelector('a')!);
		expect(menu(container).open).toBe(false);
		await fireEvent.click(open);
		await rerender({ activeHref: '/reports' });
		expect(menu(container).open).toBe(false);
	});
});

it('omits empty groups from the rail and phone menu', () => {
	const { container } = render(Sidebar, { links: [{ label: 'Empty', links: [] }] });
	expect(container.querySelector('details')).toBeNull();
});

it('closes when the first current address arrives', async () => {
	const { container, rerender } = render(Sidebar, { links, activeHref: '' });
	menu(container).showModal();
	await rerender({ activeHref: '/reports' });
	expect(menu(container).open).toBe(false);
});

it('shares one level of links with Navbar', () => {
	expectTypeOf<SidebarItem>().toEqualTypeOf<NavItem>();
	expectTypeOf(links).toMatchTypeOf<NavItem[]>();
	type Page = { label: string; href: string };
	type Group = { label: string; links: Page[] };
	expectTypeOf<{ label: string }>().not.toMatchTypeOf<SidebarItem>();
	expectTypeOf<Page & Group>().not.toMatchTypeOf<SidebarItem>();
	expectTypeOf<{ label: string; links: Group[] }>().not.toMatchTypeOf<SidebarItem>();
});

it('leaves an empty address unmarked until the app supplies a current page', () => {
	const { container } = render(Sidebar, { links: [
		{ label: 'Here', href: '' },
		{ label: 'More', links: [{ label: 'Here too', href: '' }] }
	] });
	expect(container.querySelector('[aria-current], details[open]')).toBeNull();
});

it('has no phone trigger when there are no usable links', () => {
	const { container } = render(Sidebar, { links: [{ label: 'Empty', links: [] }] });
	expect(container.querySelector('.menu-button')).toBeNull();
});
