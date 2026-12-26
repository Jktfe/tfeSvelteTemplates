import { render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KbdShortcut from './KbdShortcut.svelte';

/** What's drawn, and what's read out. */
function draw(keys: string, mac?: boolean) {
	const { container } = render(KbdShortcut, { keys, mac });
	const [spoken, ...drawn] = [...container.querySelector('kbd')!.children].map((part) => part.textContent);
	return { spoken, drawn: drawn.join(' ') };
}

afterEach(() => vi.restoreAllMocks());

describe('KbdShortcut', () => {
	it.each([
		['Cmd Shift P', '⌘ ⇧ P', 'Command Shift P', 'Ctrl + Shift + P', 'Control Shift P'],
		['Ctrl K', '⌃ K', 'Control K', 'Ctrl + K', 'Control K'],
		['alt ENTER', '⌥ ⏎', 'Option Return', 'Alt + Enter', 'Alt Enter'],
		['G then S', 'G then S', 'G then S', 'G then S', 'G then S'],
		['Cmd +', '⌘ +', 'Command +', 'Ctrl + +', 'Control +'],
		['Cdm K', 'Cdm K', 'Cdm K', 'Cdm + K', 'Cdm K'],
		// Every JavaScript object already has something called this.
		['constructor', 'constructor', 'constructor', 'constructor', 'constructor']
	])('%s', (keys, onMac, macWords, elsewhere, otherWords) => {
		expect(draw(keys, true)).toEqual({ drawn: onMac, spoken: macWords });
		expect(draw(keys, false)).toEqual({ drawn: elsewhere, spoken: otherWords });
	});

	it.each([
		['MacIntel', '⌘ K'],
		['iPad', '⌘ K'],
		['iPhone', '⌘ K'],
		['Win32', 'Ctrl + K'],
		['Linux x86_64', 'Ctrl + K']
	])('finds out for itself on %s', async (platform, drawn) => {
		vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
		const { container } = render(KbdShortcut, { keys: 'Cmd K' });
		await vi.waitFor(() => expect(container.querySelector('.guessing')).toBeNull());
		const parts = [...container.querySelectorAll('[aria-hidden]')].map((part) => part.textContent);
		expect(parts.join(' ')).toBe(drawn);
	});

	it('does not read the symbols out', () => {
		const { container } = render(KbdShortcut, { keys: 'Cmd K', mac: true });
		for (const key of container.querySelectorAll('.key')) expect(key).toHaveAttribute('aria-hidden', 'true');
	});
});
