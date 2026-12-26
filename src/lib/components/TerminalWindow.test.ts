import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import TerminalWindow, { type TerminalLine } from './TerminalWindow.svelte';

// The show itself needs a real browser: see tests/terminalwindow.spec.ts.

const lines: TerminalLine[] = [
	{ type: 'command', text: 'feed --who the-cat' },
	{ type: 'output', text: 'The cat denies it.' },
	{ type: 'command', text: 'water plants' },
	{ type: 'error', text: '<b>No, thank you.</b>' }
];

beforeEach(() => {
	vi.stubGlobal('matchMedia', () => ({ matches: false }));
	vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
});
afterEach(() => vi.unstubAllGlobals());

it('has every line from the start, as plain text', () => {
	render(TerminalWindow, { lines, title: 'kitchen' });
	expect(screen.getByRole('figure')).toHaveTextContent('kitchen');
	expect(screen.getAllByRole('listitem')).toHaveLength(4);
	expect(screen.getByText('<b>No, thank you.</b>')).toBeInTheDocument();
});

it('says which lines are commands and errors, and leaves answers alone', () => {
	render(TerminalWindow, { lines });
	const said = screen.getAllByRole('listitem').map((line) => line.textContent!.replace(/\s+/g, ' ').trim());
	expect(said[0]).toBe('$ Command: feed --who the-cat');
	expect(said[1]).toBe('The cat denies it.');
	expect(said[3]).toBe('Error: <b>No, thank you.</b>');
});

it('copies only the commands, one to a line, and says so', async () => {
	const user = userEvent.setup();
	render(TerminalWindow, { lines });
	await user.click(screen.getByRole('button', { name: 'Copy the commands' }));
	expect(await navigator.clipboard.readText()).toBe('feed --who the-cat\nwater plants');
	expect(screen.getByRole('status')).toHaveTextContent('Copied');
});

it('says when it could not copy', async () => {
	const user = userEvent.setup();
	vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
	render(TerminalWindow, { lines });
	await user.click(screen.getByRole('button', { name: 'Copy the commands' }));
	expect(screen.getByRole('status')).toHaveTextContent('Couldn’t copy');
});

it('has no Copy button with nothing to copy', () => {
	render(TerminalWindow, { lines: [{ type: 'output', text: 'Hello' }] });
	expect(screen.queryByRole('button', { name: /Copy/ })).toBeNull();
});
