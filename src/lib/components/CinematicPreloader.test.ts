import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import CinematicPreloader from './CinematicPreloader.svelte';

// The countdown, and what happens without JavaScript, are tested in real browsers: tests/preloader.spec.ts

const children = createRawSnippet(() => ({ render: () => '<h1>Welcome</h1>' }));

describe('CinematicPreloader', () => {
	it('puts the page there from the start, for everyone', () => {
		render(CinematicPreloader, { children });
		expect(screen.getByRole('heading', { name: 'Welcome' })).toBeTruthy();
		expect(screen.queryByRole('alert')).toBeNull();
	});

	it('hides the countdown from screen readers', () => {
		const { container } = render(CinematicPreloader, { children });
		expect(container.querySelector('.curtain')!.getAttribute('aria-hidden')).toBe('true');
	});

	it('only the curtain finishing ends it, not a number finishing', async () => {
		const { container } = render(CinematicPreloader, { children });
		const curtain = container.querySelector('.curtain')!;
		await fireEvent.animationEnd(curtain.querySelector('span')!);
		expect(curtain.isConnected).toBe(true);
	});
});
