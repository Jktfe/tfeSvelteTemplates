import { render, fireEvent, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, it, expect } from 'vitest';
import CRTScreen from './CRTScreen.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Lostfax</p>' }));

describe('CRTScreen', () => {
	it('renders the supplied words once and starts still', () => {
		const { container } = render(CRTScreen, { props: { children } });
		expect(screen.getByText('Lostfax').tagName).toBe('P');
		expect(container.querySelector('.crt-screen')?.getAttribute('data-profile')).toBe('amber');
		expect(container.querySelector('.crt-roll')).toBeNull();
		expect(container.querySelector('button')).toBeNull();
	});
	it.each(['amber', 'green', 'broadcast'] as const)(
		'applies %s and keeps the supplied class',
		(profile) => {
			const { container } = render(CRTScreen, { props: { profile, children, class: 'office' } });
			expect(container.querySelector('.office')?.getAttribute('data-profile')).toBe(profile);
		}
	);
	it('pauses and resumes the decorative band without replacing the words', async () => {
		const { container } = render(CRTScreen, { props: { children, roll: true } });
		const words = screen.getByText('Lostfax');
		const band = container.querySelector('.crt-roll')!;
		expect(band.getAttribute('aria-hidden')).toBe('true');
		await fireEvent.click(screen.getByText('Pause the picture'));
		expect(band.classList.contains('paused')).toBe(true);
		await fireEvent.click(screen.getByText('Resume the picture'));
		expect(band.classList.contains('paused')).toBe(false);
		expect(screen.getByText('Lostfax')).toBe(words);
	});
});
