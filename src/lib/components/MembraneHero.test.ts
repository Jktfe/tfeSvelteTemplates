import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import MembraneHero from './MembraneHero.svelte';

const children = createRawSnippet(() => ({ render: () => '<h1>Wallpaper</h1>' }));
const behind = createRawSnippet(() => ({ render: () => '<span>Pickle</span>' }));
const disconnect = vi.fn();
beforeEach(() => {
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			observe() {}
			disconnect = disconnect;
		}
	);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

test('renders the heading once, outside the button', () => {
	render(MembraneHero, { children, label: 'Knock' });
	expect(screen.getByRole('heading').textContent).toBe('Wallpaper');
	expect(screen.getByRole('button', { name: 'Knock' }).contains(screen.getByRole('heading'))).toBe(
		false
	);
});
test('the sheet works on its own and releases on cancellation', async () => {
	render(MembraneHero, { children });
	const button = screen.getByRole('button');
	await fireEvent.click(button);
	expect(button.querySelector('.mh-pushed')).toBeTruthy();
	await fireEvent.pointerCancel(button);
	expect(button.querySelector('.mh-pushed')).toBeNull();
});
test('two sheets respond independently and release when the page hides', async () => {
	render(MembraneHero, { children, behind });
	render(MembraneHero, { children, behind });
	expect(screen.queryByText('Pickle')).toBeNull();
	await fireEvent.click(screen.getAllByRole('button')[1]);
	expect(screen.getByText('Pickle').closest('button')).toBe(screen.getAllByRole('button')[1]);
	await fireEvent(document, new Event('visibilitychange'));
	expect(screen.queryByText('Pickle')).toBeNull();
	cleanup();
	expect(disconnect).toHaveBeenCalledTimes(2);
});
