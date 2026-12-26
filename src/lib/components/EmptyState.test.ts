import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import EmptyState from './EmptyState.svelte';

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('EmptyState', () => {
	it('needs only a title, and leaves out the rest', () => {
		render(EmptyState, { title: 'No letters' });
		expect(screen.getByRole('status').textContent?.trim()).toBe('No letters');
		expect(screen.getByRole('status').children).toHaveLength(1);
	});

	it('shows the words and the button, and hides the icon from screen readers', () => {
		render(EmptyState, {
			title: 'No letters',
			icon: snippet('<svg data-testid="envelope"></svg>'),
			children: snippet('<span>No bills either.</span>'),
			action: snippet('<button>Write to somebody</button>')
		});
		expect(screen.getByRole('status').textContent).toContain('No bills either.');
		expect(screen.getByRole('button', { name: 'Write to somebody' })).toBeTruthy();
		expect(screen.getByTestId('envelope').closest('[aria-hidden="true"]')).not.toBeNull();
	});

	it('has a dashed line, unless it’s plain', async () => {
		const { rerender } = render(EmptyState, { title: 'No letters' });
		expect(screen.getByRole('status').classList).toContain('tfe-empty-dashed');
		await rerender({ title: 'No letters', plain: true });
		expect(screen.getByRole('status').classList).not.toContain('tfe-empty-dashed');
	});
});
