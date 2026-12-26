import { render, screen, within, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FolderFiles, { type FileItem, type Folder } from './FolderFiles.svelte';

// The simulated browser cannot animate, so turn motion off and stub the rest.
vi.mock('svelte/motion', () => ({ prefersReducedMotion: { current: true } }));
Element.prototype.getAnimations ??= () => [];

const folders: Folder[] = [
	{ id: 1, label: 'Inbox', color: '#3b82f6', description: 'New arrivals' },
	{ id: 2, label: 'Archive', color: '#22c55e' },
	{ id: 3, label: 'Empty', color: '#f59e0b' }
];

const files: FileItem[] = [
	{ id: 1, folderId: 1, title: 'Letter', subtitle: 'From Sam', previewText: 'Hello there' },
	{ id: 2, folderId: 1, title: 'Notes', previewText: 'Monday meeting' },
	{ id: 3, folderId: 2, title: 'Old report', previewText: 'Last year' }
];

/** The names of the files on one side of the open folder. */
function titles(side: 'Selected' | 'All items') {
	return within(screen.getByRole('region', { name: side }))
		.queryAllByRole('button')
		.map((button) => button.getAttribute('aria-label'));
}

async function openFolder(name: RegExp, props = {}) {
	const user = userEvent.setup();
	const view = render(FolderFiles, { folders, files, ...props });
	await user.click(screen.getByRole('button', { name }));
	await screen.findByRole('dialog');
	return { user, ...view };
}

describe('the cabinet', () => {
	it('renders with no folders', () => {
		render(FolderFiles);
		expect(screen.getByRole('region', { name: 'Filing cabinet' })).toBeTruthy();
	});

	it('shows each folder with its description and number of files', () => {
		render(FolderFiles, { folders, files });
		expect(screen.getByRole('button', { name: /Inbox\s+2\s+files\s+New arrivals/ })).toBeTruthy();
		expect(screen.getByRole('button', { name: /Archive\s+1\s+file$/ })).toBeTruthy();
		expect(screen.getByRole('button', { name: /Empty\s+0\s+files/ })).toBeTruthy();
	});
});

describe('an open folder', () => {
	it('shows only its own files, none of them selected', async () => {
		await openFolder(/Inbox/);
		expect(screen.getByRole('dialog', { name: 'Inbox folder' })).toBeTruthy();
		expect(titles('Selected')).toEqual([]);
		expect(titles('All items')).toEqual(['Letter', 'Notes']);
		expect(screen.getByText('From Sam')).toBeTruthy();
	});

	it('says when it is empty', async () => {
		await openFolder(/Empty/);
		expect(screen.getByText('This folder is empty.')).toBeTruthy();
	});

	it('moves a file when you click it, and back when you click again', async () => {
		const { user } = await openFolder(/Inbox/);
		await user.click(screen.getByRole('button', { name: 'Letter' }));
		await waitFor(() => expect(titles('Selected')).toEqual(['Letter']));
		expect(titles('All items')).toEqual(['Notes']);
		expect(screen.getByRole('status').textContent).toBe('Letter moved to Selected.');

		const selected = within(screen.getByRole('region', { name: 'Selected' }));
		await user.click(selected.getByRole('button', { name: 'Letter' }));
		await waitFor(() => expect(titles('Selected')).toEqual([]));
		expect(titles('All items')).toEqual(['Letter', 'Notes']);
	});

	it('starts with the files you chose, and remembers new ones', async () => {
		const { user } = await openFolder(/Inbox/, { selectedIds: [2] });
		expect(titles('Selected')).toEqual(['Notes']);
		await user.click(screen.getByRole('button', { name: 'Letter' }));
		await user.click(screen.getByRole('button', { name: 'Close folder' }));
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

		await user.click(screen.getByRole('button', { name: /Inbox/ }));
		expect(titles('Selected')).toEqual(['Letter', 'Notes']);
	});

	it('is one list on a phone, and picking moves nothing', async () => {
		vi.stubGlobal('matchMedia', (query: string) => ({
			matches: query.includes('max-width'),
			media: query,
			addEventListener: () => {},
			removeEventListener: () => {}
		}));
		const { user } = await openFolder(/Inbox/);
		await user.click(screen.getByRole('button', { name: 'Letter' }));
		expect(screen.getByRole('button', { name: 'Letter' }).getAttribute('aria-pressed')).toBe('true');
		const list = within(screen.getByRole('region', { name: 'Files' }));
		expect(list.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Letter', 'Notes']);
		vi.unstubAllGlobals();
	});

	it('gives advice on an empty tray that works for a finger too', async () => {
		await openFolder(/Inbox/);
		expect(screen.getByText('Pick a file to add it here.')).toBeTruthy();
	});

	it('closes if the folder is removed', async () => {
		const { rerender } = await openFolder(/Inbox/);
		await rerender({ folders: folders.slice(1) });
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	});
});
