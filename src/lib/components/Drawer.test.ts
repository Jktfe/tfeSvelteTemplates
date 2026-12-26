/**
 * Drawer: what it renders, what closes it, and when it tells you.
 * Focus, sliding, scrolling and themes need a real browser, so they are
 * tested in tests/drawer.spec.ts.
 */
import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import DrawerTestHarness from './DrawerTestHarness.test.svelte';

const getDrawer = (container: HTMLElement) =>
	container.querySelector<HTMLDialogElement>('dialog.drawer')!;

async function clickOutside(drawer: HTMLElement) {
	await fireEvent.pointerDown(drawer, { clientX: 900, clientY: 300 });
	await fireEvent.click(drawer, { clientX: 900, clientY: 300 });
}

const pressEscape = (drawer: HTMLElement) =>
	fireEvent(drawer, new Event('cancel', { cancelable: true }));

describe('Drawer', () => {
	it('renders no content until it is opened', async () => {
		const { container, queryByTestId, getByTestId } = render(DrawerTestHarness);
		expect(getDrawer(container).open).toBe(false);
		expect(queryByTestId('drawer-heading')).toBeNull();

		await fireEvent.click(getByTestId('trigger'));
		expect(getDrawer(container).open).toBe(true);
		expect(getByTestId('drawer-heading').textContent).toBe('Drawer content');
	});

	it('keeps what people typed after closing', async () => {
		const { container, getByTestId } = render(DrawerTestHarness, { open: true });
		await fireEvent.input(getByTestId('first-input'), { target: { value: 'Dear goose' } });
		await fireEvent.click(getByTestId('close-btn'));
		expect(getDrawer(container).open).toBe(false);
		await fireEvent.click(getByTestId('trigger'));
		expect(getByTestId('first-input')).toHaveProperty('value', 'Dear goose');
	});

	it('has a name for screen readers', () => {
		const { container } = render(DrawerTestHarness, { open: true, ariaLabel: 'Settings panel' });
		expect(getDrawer(container).getAttribute('aria-label')).toBe('Settings panel');
	});

	it.each(['left', 'right', 'top', 'bottom'] as const)('can sit on the %s edge', (position) => {
		const { container } = render(DrawerTestHarness, { open: true, position });
		expect(getDrawer(container).classList.contains(`drawer-${position}`)).toBe(true);
	});

	it.each([
		[undefined, '320px'],
		[480, '480px'],
		['70vh', '70vh']
	])('turns size %s into %s', (size, expected) => {
		const { container } = render(DrawerTestHarness, { open: true, size });
		expect(getDrawer(container).style.getPropertyValue('--drawer-size')).toBe(expected);
	});

	it.each([
		['Esc', pressEscape],
		['a click outside', clickOutside]
	])('closes on %s and calls onClose once', async (_name, dismiss) => {
		const onClose = vi.fn();
		const { container } = render(DrawerTestHarness, { open: true, onClose });
		await dismiss(getDrawer(container));
		expect(getDrawer(container).open).toBe(false);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it.each([
		['Esc', pressEscape],
		['a click outside', clickOutside]
	])('ignores %s when persistent', async (_name, dismiss) => {
		const onClose = vi.fn();
		const { container } = render(DrawerTestHarness, { open: true, persistent: true, onClose });
		await dismiss(getDrawer(container));
		expect(getDrawer(container).open).toBe(true);
		expect(onClose).not.toHaveBeenCalled();
	});

	it('calls onClose when your own button closes it, but not before it has opened', async () => {
		const onClose = vi.fn();
		const { getByTestId } = render(DrawerTestHarness, { onClose });
		expect(onClose).not.toHaveBeenCalled();
		await fireEvent.click(getByTestId('trigger'));
		await fireEvent.click(getByTestId('close-btn'));
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('stays open when a file picker inside it is cancelled', async () => {
		const { container, getByTestId } = render(DrawerTestHarness, { open: true });
		await fireEvent(getByTestId('first-input'), new Event('cancel', { bubbles: true }));
		expect(getDrawer(container).open).toBe(true);
	});

	it('a held Enter doesn’t carry on into it, or out of it, and nothing else on the page changes', async () => {
		const { container } = render(DrawerTestHarness);
		const box = getDrawer(container);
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
