// The movement, the keyboard and the themes need a real browser, so they're in tests/morphingdialog.spec.ts.
import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import Harness from './MorphingDialogTestHarness.test.svelte';

function setup(props = {}) {
	const view = render(Harness, props);
	return { ...view, dialog: view.container.querySelector('dialog')!, trigger: view.getByText('Open dialog') };
}

describe('MorphingDialog', () => {
	it('opens when you press the button', async () => {
		const { dialog, trigger } = setup();
		expect(dialog.open).toBe(false);
		await fireEvent.click(trigger);
		expect(dialog.open).toBe(true);
	});

	it('has a name, and the browser can open it without us', () => {
		const { dialog, trigger } = setup();
		expect(dialog.getAttribute('aria-label')).toBe('A goose');
		expect(trigger.getAttribute('command')).toBe('show-modal');
		expect(trigger.getAttribute('commandfor')).toBe(dialog.id);
	});

	it.each([
		['its close button', (dialog: HTMLElement) => fireEvent.click(dialog.querySelector('button')!)],
		['Esc', (dialog: HTMLElement) => fireEvent(dialog, new Event('cancel', { cancelable: true }))],
		[
			'a press outside',
			async (dialog: HTMLElement) => {
				await fireEvent.pointerDown(dialog);
				await fireEvent.click(dialog);
			}
		]
	])('closes with %s', async (_, close) => {
		const { dialog } = setup({ open: true });
		expect(dialog.open).toBe(true);
		await close(dialog);
		expect(dialog.open).toBe(false);
	});

	it('opens and closes from your own code', async () => {
		const { dialog, getByText } = setup();
		await fireEvent.click(getByText('Outside button'));
		expect(dialog.open).toBe(true);
		await fireEvent.click(getByText('Outside button'));
		expect(dialog.open).toBe(false);
	});

	it('stays open when a file picker inside it is cancelled', async () => {
		const { dialog, getByLabelText } = setup({ open: true });
		await fireEvent(getByLabelText('Photo'), new Event('cancel', { bubbles: true }));
		expect(dialog.open).toBe(true);
	});

	// This page has nothing else on it, so nothing else can be doing the stopping.
	it('a held Enter doesn’t carry on into it, or out of it, and nothing else on the page changes', async () => {
		const { dialog } = setup();
		const [first, second] = [0, 1].map(() => document.body.appendChild(document.createElement('button')));
		// These give back false when something has stopped the key from working.
		const press = (where: Element) => fireEvent.keyDown(where, { key: 'Enter' });
		const hold = (where: Element) => fireEvent.keyDown(where, { key: 'Enter', repeat: true });
		await press(first);
		expect(await hold(dialog)).toBe(false);
		expect(await hold(second)).toBe(true);
		await press(dialog);
		expect(await hold(dialog)).toBe(true);
		expect(await hold(first)).toBe(false);
		first.remove();
		second.remove();
	});
});
