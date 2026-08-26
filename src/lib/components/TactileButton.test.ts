import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import TactileButton from './TactileButton.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<span>Click Me</span>`
}));

describe('TactileButton', () => {
	it('renders children and handles clicks', async () => {
		const onClick = vi.fn();
		const { container } = render(TactileButton, {
			props: { onclick: onClick, children: testSnippet }
		});
		const btn = container.querySelector('button');
		expect(btn?.textContent).toContain('Click Me');
		
		await fireEvent.pointerDown(btn as Element);
		await fireEvent.pointerUp(btn as Element);
		expect(onClick).toHaveBeenCalled();
	});

	it('respects disabled state', async () => {
		const onClick = vi.fn();
		const { container } = render(TactileButton, {
			props: { onclick: onClick, disabled: true, children: testSnippet }
		});
		const btn = container.querySelector('button');
		
		await fireEvent.pointerDown(btn as Element);
		await fireEvent.pointerUp(btn as Element);
		expect(onClick).not.toHaveBeenCalled();
		expect(btn?.getAttribute('aria-disabled')).toBe('true');
	});
});
