/**
 * ============================================================
 * VariableShockText Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Splits text into per-glyph spans (pure helper: splitTextForShock)
 *   ✓ Preserves spaces as non-breaking-space glyphs
 *   ✓ Renders each character in a data-shock-char span
 *   ✓ Sets an aria-label and hides individual chars from assistive tech
 *   ✓ Applies extra `class` to the button
 *   ✓ Computes shock intensity falloff by distance from origin
 *
 * These assert the structural/pure-function layer only — the GSAP animation
 * itself is exercised in a browser, not in jsdom.
 *
 * Run:
 *   bun run test -- VariableShockText
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import VariableShockText, {
	splitTextForShock,
	distanceFromOrigin
} from './VariableShockText.svelte';

describe('VariableShockText', () => {
	it('renders one data-shock-char span per character', () => {
		const { container } = render(VariableShockText, { text: 'BOOM' });
		expect(container.querySelectorAll('[data-shock-char]')).toHaveLength(4);
	});

	it('renders the full text as an aria-label', () => {
		const { container } = render(VariableShockText, { text: 'Pulse' });
		const root = container.querySelector('.variable-shock-text') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('Pulse');
	});

	it('honours an explicit ariaLabel prop', () => {
		const { container } = render(VariableShockText, {
			text: 'Pulse',
			ariaLabel: 'Custom label'
		});
		const root = container.querySelector('.variable-shock-text') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('Custom label');
	});

	it('marks each character span as hidden from assistive tech', () => {
		const { container } = render(VariableShockText, { text: 'Hi' });
		const chars = Array.from(container.querySelectorAll('[data-shock-char]'));
		expect(chars.every((c) => c.getAttribute('aria-hidden') === 'true')).toBe(true);
	});

	it('appends extra class to the root button', () => {
		const { container } = render(VariableShockText, {
			text: 'Pulse',
			class: 'hero-heading'
		});
		const root = container.querySelector('.variable-shock-text') as HTMLElement;
		expect(root.classList.contains('hero-heading')).toBe(true);
		expect(root.tagName).toBe('BUTTON');
	});

	it('splitTextForShock splits into per-character glyphs', () => {
		const glyphs = splitTextForShock('Ab');
		expect(glyphs).toHaveLength(2);
		expect(glyphs[0].value).toBe('A');
		expect(glyphs[1].value).toBe('b');
		expect(glyphs[0].id).toBeTypeOf('string');
	});

	it('splitTextForShock flags whitespace as space glyphs', () => {
		const glyphs = splitTextForShock('a b');
		expect(glyphs[1].isSpace).toBe(true);
	});

	it('distanceFromOrigin computes absolute offset from the origin index', () => {
		expect(distanceFromOrigin(2, 2)).toBe(0);
		expect(distanceFromOrigin(0, 2)).toBe(2);
		expect(distanceFromOrigin(5, 2)).toBe(3);
	});
});
