import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Marquee from './Marquee.svelte';
import Harness from './MarqueeTestHarness.test.svelte';

describe('Marquee', () => {
	it('renders nothing when no content was supplied', () => {
		render(Marquee);
		expect(screen.queryByRole('region')).toBeNull();
	});

	it('exposes a labelled, keyboard-scrollable viewport', () => {
		const { container } = render(Harness);
		const region = screen.getByRole('region', { name: 'Studio partners' });
		expect(region).toHaveAttribute('tabindex', '0');
		expect(region).toHaveStyle('--duration: 12s; --direction: reverse;');
		expect(container.querySelector('.partner-rail')).toContainElement(region);
	});

	it('lets the reader switch between pause and resume', async () => {
		const { container } = render(Harness);
		await fireEvent.click(screen.getByRole('button', { name: 'Pause motion' }));
		expect(container.querySelector('.partner-rail')).toHaveAttribute('data-paused', 'true');
		await fireEvent.click(screen.getByRole('button', { name: 'Resume motion' }));
		expect(container.querySelector('.partner-rail')).toHaveAttribute('data-paused', 'false');
	});
});
