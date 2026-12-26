import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import ShineBorder from './ShineBorder.svelte';
import source from './ShineBorder.svelte?raw';

const children = createRawSnippet(() => ({ render: () => '<button>Buy now</button>' }));

function renderBorder(props = {}) {
	const { container, getByRole } = render(ShineBorder, { props: { children, ...props } });
	return { border: container.querySelector<HTMLElement>('.shine-border')!, getByRole };
}

describe('ShineBorder', () => {
	it('shows the content you put inside it', () => {
		const { getByRole } = renderBorder();
		expect(getByRole('button', { name: 'Buy now' })).toBeInTheDocument();
	});

	it('looks right with no props at all', () => {
		const { style } = renderBorder().border;
		expect(style.getPropertyValue('--color')).toBe('#146ef5');
		expect(style.getPropertyValue('--lap')).toBe('3s');
		expect(style.getPropertyValue('--width')).toBe('2px');
		expect(style.getPropertyValue('--radius')).toBe('8px');
	});

	it('passes every prop on to the CSS', () => {
		const { style } = renderBorder({
			color: 'red',
			colorTo: 'gold',
			duration: 5,
			borderWidth: 4,
			borderRadius: 16
		}).border;
		expect(style.getPropertyValue('--color')).toBe('red');
		expect(style.getPropertyValue('--color-to')).toBe('gold');
		expect(style.getPropertyValue('--lap')).toBe('5s');
		expect(style.getPropertyValue('--width')).toBe('4px');
		expect(style.getPropertyValue('--radius')).toBe('16px');
	});

	it('uses one colour for the whole light unless colorTo is given', () => {
		const { style } = renderBorder({ color: 'red' }).border;
		expect(style.getPropertyValue('--color-to')).toBe('red');
	});

	it('hides the decoration from screen readers', () => {
		const { border } = renderBorder();
		expect(border.querySelector('.glow')).toHaveAttribute('aria-hidden', 'true');
	});

	// The test browser cannot switch reduced motion on, so this checks the rule is
	// there. A very short duration is not good enough: on a loop, that flickers.
	it('stops the light, rather than speeding it up, for reduced motion', () => {
		const rule = source.split('@media (prefers-reduced-motion: reduce)')[1];
		expect(rule).toMatch(/animation:\s*none/);
	});

	it('can be copied as a single file', () => {
		const code = source.slice(source.indexOf('<script'));
		expect(code).not.toContain('$lib');
	});
});
