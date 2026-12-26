import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, cleanup } from '@testing-library/svelte';
import ContextMenuTestHarness from './ContextMenuTestHarness.test.svelte';
import {
	isInteractiveItem,
	nextEnabledIndex,
	type ContextMenuItem
} from './ContextMenu.svelte';

afterEach(() => {
	cleanup();
});

describe('ContextMenu — pure helpers', () => {
	describe('isInteractiveItem', () => {
		it('returns false for divider entries', () => {
			expect(isInteractiveItem({ type: 'divider' })).toBe(false);
		});

		it('returns true for action items', () => {
			expect(isInteractiveItem({ id: 'edit', label: 'Edit' })).toBe(true);
		});

		it('returns true for action items with all optional fields', () => {
			expect(
				isInteractiveItem({
					id: 'delete',
					label: 'Delete',
					shortcut: '⌫',
					disabled: true,
					danger: true
				})
			).toBe(true);
		});
	});

	describe('nextEnabledIndex', () => {
		const items: ContextMenuItem[] = [
			{ id: 'a', label: 'A' },
			{ id: 'b', label: 'B' },
			{ type: 'divider' },
			{ id: 'c', label: 'C', disabled: true },
			{ id: 'd', label: 'D' }
		];

		it('returns the first enabled item from the top when current = -1, direction = 1', () => {
			expect(nextEnabledIndex(items, -1, 1)).toBe(0);
		});

		it('skips dividers when walking forward', () => {
			expect(nextEnabledIndex(items, 1, 1)).toBe(4);
		});

		it('skips disabled items when walking forward', () => {
			expect(nextEnabledIndex(items, 2, 1)).toBe(4);
		});

		it('wraps around from the last enabled item to the first', () => {
			expect(nextEnabledIndex(items, 4, 1)).toBe(0);
		});

		it('walks backward correctly, skipping dividers and disabled', () => {
			expect(nextEnabledIndex(items, 4, -1)).toBe(1);
		});

		it('wraps backward from the first item to the last enabled', () => {
			expect(nextEnabledIndex(items, 0, -1)).toBe(4);
		});

		it('returns -1 when no enabled item exists', () => {
			const allDisabled: ContextMenuItem[] = [
				{ type: 'divider' },
				{ id: 'a', label: 'A', disabled: true },
				{ type: 'divider' }
			];
			expect(nextEnabledIndex(allDisabled, -1, 1)).toBe(-1);
		});

		it('returns -1 for an empty list', () => {
			expect(nextEnabledIndex([], -1, 1)).toBe(-1);
		});
	});

});

describe('ContextMenu — render contract', () => {
	it('renders the trigger content via children snippet', () => {
		render(ContextMenuTestHarness);
		expect(screen.getByTestId('trigger-content')).toBeTruthy();
		expect(screen.getByTestId('trigger-content').textContent).toContain('Right-click target');
	});

	it('hides the menu from the accessibility tree when closed', () => {
		render(ContextMenuTestHarness);
		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('exposes aria-haspopup=menu and aria-expanded=false on the trigger', () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger');
		expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
		expect(trigger?.getAttribute('aria-expanded')).toBe('false');
	});

	it('marks the trigger aria-disabled when disabled prop is true', () => {
		const { container } = render(ContextMenuTestHarness, { props: { disabled: true } });
		const trigger = container.querySelector('.ctx-trigger');
		expect(trigger?.getAttribute('aria-disabled')).toBe('true');
		expect(trigger?.classList.contains('ctx-trigger-disabled')).toBe(true);
	});

	it('honours an extra class on the trigger wrapper', () => {
		const { container } = render(ContextMenuTestHarness, { props: { class: 'custom-trigger' } });
		expect(container.querySelector('.ctx-trigger')?.classList.contains('custom-trigger')).toBe(true);
	});
});

describe('ContextMenu — pointer interaction', () => {
	it('opens the menu on contextmenu event with role=menu visible', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger, { clientX: 50, clientY: 50 });

		const menu = await screen.findByRole('menu');
		expect(menu).toBeTruthy();
		expect(menu.getAttribute('aria-orientation')).toBe('vertical');
		expect(menu.getAttribute('aria-label')).toBe('Context menu');
	});

	it('renders interactive items as menuitem buttons and dividers as separators', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const items = screen.getAllByRole('menuitem');
		expect(items).toHaveLength(3);
		const dividers = container.querySelectorAll('[role="separator"]');
		expect(dividers).toHaveLength(1);
	});

	it('flags trigger aria-expanded=true while open', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('fires onSelect with the clicked item id and closes the menu', async () => {
		const onSelect = vi.fn();
		const { container } = render(ContextMenuTestHarness, { props: { onSelect } });
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const editItem = container.querySelector('[data-context-menu-item-id="edit"]') as HTMLElement;
		await fireEvent.click(editItem);

		expect(onSelect).toHaveBeenCalledTimes(1);
		expect(onSelect).toHaveBeenCalledWith('edit');
		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('renders danger items with the danger class', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const deleteItem = container.querySelector('[data-context-menu-item-id="delete"]') as HTMLElement;
		expect(deleteItem.classList.contains('ctx-item-danger')).toBe(true);
	});

	it('does not open the menu when disabled', async () => {
		const { container } = render(ContextMenuTestHarness, { props: { disabled: true } });
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('renders items with shortcut hint text', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const copyItem = container.querySelector('[data-context-menu-item-id="copy"]');
		expect(copyItem?.querySelector('.ctx-item-shortcut')?.textContent).toBe('⌘C');
	});

	it('closes the menu when the user clicks outside', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		expect(screen.queryByRole('menu')).toBeTruthy();

		await fireEvent.pointerDown(document.body);
		expect(screen.queryByRole('menu')).toBeNull();
	});
});

describe('ContextMenu — keyboard interaction', () => {
	it('opens via Shift+F10 on the trigger', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.keyDown(trigger, { key: 'F10', shiftKey: true });

		expect(screen.queryByRole('menu')).toBeTruthy();
	});

	it('opens via the dedicated ContextMenu key on the trigger', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.keyDown(trigger, { key: 'ContextMenu' });

		expect(screen.queryByRole('menu')).toBeTruthy();
	});

	it('Escape on the menu closes it', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const menu = screen.getByRole('menu');
		await fireEvent.keyDown(menu, { key: 'Escape' });

		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('Tab on the menu closes it', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);

		const menu = screen.getByRole('menu');
		await fireEvent.keyDown(menu, { key: 'Tab' });

		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('moves focus to the first enabled item on open and returns it to the trigger on Escape', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;
		trigger.focus();

		await fireEvent.keyDown(trigger, { key: 'F10', shiftKey: true });
		expect(document.activeElement?.getAttribute('data-context-menu-item-id')).toBe('edit');

		await fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
		expect(screen.queryByRole('menu')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it('ArrowDown/ArrowUp move focus across items, skipping dividers and wrapping', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);
		const menu = screen.getByRole('menu');
		const focusedId = () => document.activeElement?.getAttribute('data-context-menu-item-id');

		await fireEvent.keyDown(menu, { key: 'ArrowDown' });
		expect(focusedId()).toBe('copy');
		await fireEvent.keyDown(menu, { key: 'ArrowDown' });
		expect(focusedId()).toBe('delete');
		await fireEvent.keyDown(menu, { key: 'ArrowDown' });
		expect(focusedId()).toBe('edit');
		await fireEvent.keyDown(menu, { key: 'ArrowUp' });
		expect(focusedId()).toBe('delete');
	});

	it('closes on a window-level Escape even when focus has left the menu', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;

		await fireEvent.contextMenu(trigger);
		expect(screen.getByRole('menu')).toBeTruthy();

		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(screen.queryByRole('menu')).toBeNull();
	});

	it('focuses the menu itself when no item is enabled', async () => {
		const { container } = render(ContextMenuTestHarness, {
			props: { items: [{ id: 'edit', label: 'Edit', disabled: true }] }
		});
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;
		await fireEvent.keyDown(trigger, { key: 'Enter' });
		const menu = screen.getByRole('menu');
		expect(document.activeElement).toBe(menu);
		await fireEvent.keyDown(menu, { key: 'Escape' });
		expect(document.activeElement).toBe(trigger);
	});

	it('opens on ordinary activation without intercepting nested buttons', async () => {
		const { container } = render(ContextMenuTestHarness);
		const trigger = container.querySelector('.ctx-trigger') as HTMLElement;
		const nested = document.createElement('button');
		trigger.append(nested);
		await fireEvent.click(nested);
		expect(screen.queryByRole('menu')).toBeNull();
		await fireEvent.click(screen.getByTestId('trigger-content'));
		expect(screen.getByRole('menu')).toBeTruthy();
	});
});
