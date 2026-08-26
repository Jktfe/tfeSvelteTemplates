/**
 * ============================================================
 * StaggeredMenu Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders menu links for each item
 *   ✓ Renders nothing when isOpen=false
 *   ✓ Marks the active item with aria-current="page"
 *   ✓ Renders item icons when provided
 *   ✓ Applies a stagger delay per item index
 *
 * Run:
 *   bun run test -- StaggeredMenu
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import StaggeredMenu from './StaggeredMenu.svelte';

const items = [
	{ href: '/', label: 'Home', active: true },
	{ href: '/about', label: 'About', icon: '👤' },
	{ href: '/contact', label: 'Contact', icon: '📧' }
];

describe('StaggeredMenu', () => {
	it('renders a link for each item', () => {
		const { getAllByRole } = render(StaggeredMenu, { items });
		const links = getAllByRole('link');
		expect(links).toHaveLength(3);
	});

	it('renders item labels', () => {
		const { getByText } = render(StaggeredMenu, { items });
		expect(getByText('Home')).toBeTruthy();
		expect(getByText('About')).toBeTruthy();
		expect(getByText('Contact')).toBeTruthy();
	});

	it('renders nothing when isOpen=false', () => {
		const { queryByRole } = render(StaggeredMenu, { items, isOpen: false });
		expect(queryByRole('link')).toBeNull();
	});

	it('marks the active item with aria-current="page"', () => {
		const { container } = render(StaggeredMenu, { items });
		const activeLink = container.querySelector('.menu-link.active') as HTMLElement;
		expect(activeLink).toBeTruthy();
		expect(activeLink.getAttribute('aria-current')).toBe('page');
	});

	it('leaves non-active links without aria-current', () => {
		const { container } = render(StaggeredMenu, { items });
		const links = Array.from(container.querySelectorAll('.menu-link'));
		expect(links[1].getAttribute('aria-current')).toBeNull();
	});

	it('renders item icons when provided', () => {
		const { container } = render(StaggeredMenu, { items });
		expect(container.querySelectorAll('.menu-icon')).toHaveLength(2);
	});

	it('applies a stagger delay per item index', () => {
		const { container } = render(StaggeredMenu, { items });
		const items_ = Array.from(container.querySelectorAll('.menu-item'));
		expect(items_[0].getAttribute('style')).toContain('--stagger-delay: 0s');
		expect(items_[1].getAttribute('style')).toContain('--stagger-delay: 0.05s');
	});
});
