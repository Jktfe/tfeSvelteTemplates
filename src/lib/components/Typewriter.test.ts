/**
 * ============================================================
 * Typewriter Tests
 * ============================================================
 *
 * Covers:
 *   ✓ Renders the wrapper with an aria-label of the current phrase
 *   ✓ Renders the blinking cursor by default
 *   ✓ Hides the cursor when showCursor=false
 *   ✓ Renders a custom cursor character
 *   ✓ Appends extra `class` to the container
 *
 * Note: the animation loop runs on a timer so we assert the static
 * markup/attributes rather than mid-animation text.
 *
 * Run:
 *   bun run test -- Typewriter
 * ============================================================
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import Typewriter from './Typewriter.svelte';

describe('Typewriter', () => {
	it('renders an aria-label of the current phrase for screen readers', () => {
		const { container } = render(Typewriter, {
			phrases: ['Hello World', 'Welcome Home']
		});
		const root = container.querySelector('.typewriter') as HTMLElement;
		expect(root.getAttribute('aria-label')).toBe('Hello World');
	});

	it('renders the blinking cursor by default', () => {
		const { container } = render(Typewriter, { phrases: ['Hi'] });
		expect(container.querySelector('.typewriter-cursor')).toBeTruthy();
	});

	it('hides the cursor when showCursor=false', () => {
		const { container } = render(Typewriter, {
			phrases: ['Hi'],
			showCursor: false
		});
		expect(container.querySelector('.typewriter-cursor')).toBeNull();
	});

	it('renders a custom cursor character', () => {
		const { container } = render(Typewriter, {
			phrases: ['Hi'],
			cursorChar: '▌'
		});
		const cursor = container.querySelector('.typewriter-cursor') as HTMLElement;
		expect(cursor?.textContent).toBe('▌');
	});

	it('appends extra class to the container', () => {
		const { container } = render(Typewriter, {
			phrases: ['Hi'],
			class: 'hero-title'
		});
		const root = container.querySelector('.typewriter') as HTMLElement;
		expect(root.classList.contains('hero-title')).toBe(true);
	});

	it('marks the animated text as hidden from assistive tech', () => {
		const { container } = render(Typewriter, { phrases: ['Hi'] });
		const text = container.querySelector('.typewriter-text') as HTMLElement;
		expect(text.getAttribute('aria-hidden')).toBe('true');
	});
});
