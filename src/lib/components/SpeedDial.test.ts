import { fireEvent, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import SpeedDial from './SpeedDial.svelte';

const actions = [
	{ id: 'photo', label: 'Photo', icon: '📷' },
	{ id: 'file', label: 'File', disabled: true },
	{ id: 'link', label: 'Link' }
];
const trigger = () => screen.getByRole('button', { name: 'Actions' });

function outsideButton() {
	const button = document.createElement('button');
	button.textContent = 'Outside';
	document.body.append(button);
	return button;
}

describe('SpeedDial', () => {
	it('has a labelled disclosure trigger with no actions in the accessibility tree when closed', async () => {
		render(SpeedDial, { actions });
		const button = trigger();
		expect(button).toHaveAttribute('aria-expanded', 'false');
		expect(button).not.toHaveAttribute('aria-haspopup');
		const panel = document.getElementById(button.getAttribute('aria-controls')!);
		expect(panel).toHaveAttribute('hidden');
		expect(screen.queryByRole('button', { name: 'Photo' })).toBeNull();
		await fireEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');
		expect(within(panel!).getByRole('button', { name: 'Photo' })).toBeVisible();
		await fireEvent.click(button);
		expect(panel).toHaveAttribute('hidden');
	});

	it('shows visible labels and calls the chosen action after restoring focus', async () => {
		const onPhoto = vi.fn(() => expect(trigger()).toHaveFocus());
		render(SpeedDial, { actions: [{ ...actions[0], onclick: onPhoto }] });
		const user = userEvent.setup();
		await user.click(trigger());
		const photo = screen.getByRole('button', { name: 'Photo' });
		expect(photo).toHaveTextContent('Photo');
		await user.click(photo);
		expect(onPhoto).toHaveBeenCalledOnce();
		expect(trigger()).toHaveAttribute('aria-expanded', 'false');
	});

	it('keeps native Tab order, skips disabled buttons and closes on leaving', async () => {
		render(SpeedDial, { actions });
		const external = outsideButton();
		try {
			const user = userEvent.setup();
			trigger().focus();
			await user.keyboard('{Enter}');
			await user.tab();
			expect(screen.getByRole('button', { name: 'Photo' })).toHaveFocus();
			expect(screen.getByRole('button', { name: 'File' })).toBeDisabled();
			await user.tab();
			expect(screen.getByRole('button', { name: 'Link' })).toHaveFocus();
			await user.tab();
			expect(external).toHaveFocus();
			expect(trigger()).toHaveAttribute('aria-expanded', 'false');
		} finally {
			external.remove();
		}
	});

	it('focuses the trigger on open even when a click does not move focus', async () => {
		render(SpeedDial, { actions });
		const button = trigger();
		expect(button).not.toHaveFocus();
		// A bare click reproduces Safari's activation without native button focus.
		await fireEvent.click(button);
		expect(button).toHaveFocus();
		await userEvent.setup().keyboard('{Escape}');
		expect(button).toHaveAttribute('aria-expanded', 'false');
		expect(button).toHaveFocus();
	});

	it('preserves focus during an open-dial press without intercepting keyboard activation', async () => {
		const onPhoto = vi.fn();
		render(SpeedDial, { actions: [{ ...actions[0], onclick: onPhoto }] });
		const button = trigger();
		const user = userEvent.setup();
		expect(await fireEvent.mouseDown(button, { button: 0 })).toBe(true);
		await fireEvent.click(button);
		const photo = screen.getByRole('button', { name: 'Photo' });
		expect(await fireEvent.mouseDown(photo, { button: 0 })).toBe(false);
		expect(await fireEvent.mouseDown(button, { button: 0 })).toBe(false);
		expect(await fireEvent.mouseDown(photo, { button: 2 })).toBe(true);
		expect(onPhoto).not.toHaveBeenCalled();
		expect(button).toHaveFocus();
		await user.tab();
		expect(photo).toHaveFocus();
		await user.keyboard('{Enter}');
		expect(onPhoto).toHaveBeenCalledOnce();
		expect(button).toHaveFocus();
	});

	it('closes on Escape inside and returns focus to the trigger', async () => {
		render(SpeedDial, { actions, isOpen: true });
		const photo = screen.getByRole('button', { name: 'Photo' });
		photo.focus();
		await userEvent.setup().keyboard('{Escape}');
		expect(trigger()).toHaveFocus();
		expect(trigger()).toHaveAttribute('aria-expanded', 'false');
	});

	it('dismisses outside clicks without moving focus back to the trigger', async () => {
		render(SpeedDial, { actions, isOpen: true });
		const external = outsideButton();
		try {
			await userEvent.setup().click(external);
			expect(external).toHaveFocus();
			expect(trigger()).toHaveAttribute('aria-expanded', 'false');
		} finally {
			external.remove();
		}
	});

	it('leaves other dials alone on a scoped Escape', async () => {
		render(SpeedDial, { actions, isOpen: true, buttonLabel: 'First' });
		render(SpeedDial, { actions, isOpen: true, buttonLabel: 'Second' });
		const first = screen.getByRole('button', { name: 'First' });
		const second = screen.getByRole('button', { name: 'Second' });
		expect(first.getAttribute('aria-controls')).not.toBe(second.getAttribute('aria-controls'));
		await fireEvent.keyDown(first, { key: 'Escape' });
		expect(first).toHaveAttribute('aria-expanded', 'false');
		expect(second).toHaveAttribute('aria-expanded', 'true');
	});

	it('renders icon snippets as markup and strings literally', () => {
		const text = '<svg></svg>';
		const icon = createRawSnippet(() => ({ render: () => '<svg viewBox="0 0 24 24"></svg>' }));
		render(SpeedDial, {
			actions: [{ id: 'photo', label: 'Photo', icon: text }], buttonIcon: icon, isOpen: true
		});
		const action = screen.getByRole('button', { name: 'Photo' });
		expect(action).toHaveTextContent(text);
		expect(action.querySelector('svg')).toBeNull();
		expect(trigger().querySelector('svg')).toBeInTheDocument();
	});

	it('disables the whole dial when requested or empty', () => {
		render(SpeedDial);
		expect(trigger()).toBeDisabled();
		render(SpeedDial, { actions, isOpen: true, disabled: true, buttonLabel: 'Disabled dial' });
		expect(screen.getByRole('button', { name: 'Disabled dial' })).toBeDisabled();
		expect(screen.queryByRole('button', { name: 'Photo' })).toBeNull();
	});

	it.each([
		{ type: 'linear', direction: 'down', x: '0px', y: '100px' },
		{ type: 'circle', direction: 'up', x: '43px', y: '25px' },
		{ type: 'semi-circle', direction: 'left', x: '-50px', y: '0px' },
		{ type: 'quarter-circle', direction: 'up', x: '-43px', y: '-26px' }
	] as const)('positions the $type fan and applies the stagger', ({ type, direction, x, y }) => {
		render(SpeedDial, { actions, isOpen: true, type, direction, radius: 50, transitionDelay: 10 });
		expect(screen.getByRole('button', { name: 'File' })).toHaveStyle({ '--x': x, '--y': y, '--delay': '10ms' });
	});
});
