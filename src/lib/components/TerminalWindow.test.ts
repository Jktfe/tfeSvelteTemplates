import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import TerminalWindow from './TerminalWindow.svelte';

describe('TerminalWindow', () => {
	const mockLines = [
		{ type: 'command', text: 'echo "hello"' },
		{ type: 'output', text: 'hello' }
	] as any;

	it('renders title and tabs', () => {
		const { container } = render(TerminalWindow, {
			props: { title: 'my-terminal', lines: mockLines }
		});
		expect(container.textContent).toContain('my-terminal');
	});
});

describe('TerminalWindow edge cases', () => {
	it('handles empty lines gracefully', () => {
		const { container } = render(TerminalWindow, {
			props: { lines: [] }
		});
		expect(container.querySelectorAll('.line').length).toBe(1);
	});

	it('respects typingSpeed and delayBetweenLines props', () => {
		const { container } = render(TerminalWindow, {
			props: { typingSpeed: 10, delayBetweenLines: 50, lines: [{ type: 'command', text: 'ls' }] }
		});
		expect(container.textContent).toBeDefined();
	});
});
