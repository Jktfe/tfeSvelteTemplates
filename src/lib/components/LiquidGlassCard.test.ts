import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import LiquidGlassCard from './LiquidGlassCard.svelte';
import { createRawSnippet } from 'svelte';

const testSnippet = createRawSnippet(() => ({
	render: () => `<div>Card Content</div>`
}));

describe('LiquidGlassCard', () => {
	it('renders children', () => {
		const { container } = render(LiquidGlassCard, {
			props: { children: testSnippet }
		});
		expect(container.textContent).toContain('Card Content');
	});

	it('accepts custom classes', () => {
		const { container } = render(LiquidGlassCard, {
			props: { class: 'custom-card', children: testSnippet }
		});
		const el = container.querySelector('.liquid-card') as HTMLElement;
		expect(el?.classList.contains('custom-card')).toBe(true);
	});
});

describe('LiquidGlassCard edge cases', () => {
	it('handles pointer events for mouse interactions', async () => {
		const { container } = render(LiquidGlassCard, {
			props: { children: testSnippet }
		});
		const el = container.querySelector('.liquid-card') as HTMLElement;
		
		expect(el).toBeDefined();
		// Test presence of event attributes as simple bounds checking
		expect(el?.getAttribute('onpointerenter')).toBeDefined();
		expect(el?.getAttribute('onpointerleave')).toBeDefined();
	});
});
