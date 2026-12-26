import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import ComicReader from './ComicReader.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>One</p>' }));

describe('ComicReader', () => {
	it('starts on the whole page, with the comic named', () => {
		render(ComicReader, { children, title: 'My comic' });
		expect(screen.getByRole('group', { name: 'My comic' })).toBeTruthy();
		expect(screen.getByRole('status').textContent).toBe('Whole page');
		expect(screen.getByText('One')).toBeTruthy();
	});

	it('goes to the first panel, and back out after the last', async () => {
		render(ComicReader, { children });
		await userEvent.click(screen.getByRole('button', { name: 'Next' }));
		expect(screen.getByRole('status').textContent).toBe('Panel 1 of 1');
		await userEvent.click(screen.getByRole('button', { name: 'Next' }));
		expect(screen.getByRole('status').textContent).toBe('Whole page');
	});

	it('can start on a panel', () => {
		render(ComicReader, { children, panel: 0 });
		expect(screen.getByRole('button', { name: 'See whole page' })).toBeTruthy();
	});

	it('shows the whole page if the panel being read is taken away', async () => {
		render(ComicReader, { children, panel: 0 });
		screen.getByText('One').remove();
		await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('Whole page'));
	});
});
