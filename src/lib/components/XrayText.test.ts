import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import XrayText from './XrayText.svelte';

const props = { text: 'Just socks', revealText: '28 cheeses' };

describe('XrayText', () => {
	it('is a button that says both things', () => {
		render(XrayText, props);
		expect(screen.getByRole('button', { name: /Just socks\s*28 cheeses/ })).toBeTruthy();
	});

	it('opens and closes, with a press or the keyboard', async () => {
		render(XrayText, props);
		const button = screen.getByRole('button');
		await userEvent.click(button);
		expect(button.getAttribute('aria-pressed')).toBe('true');
		await userEvent.keyboard('{Enter}');
		expect(button.getAttribute('aria-pressed')).toBe('false');
	});
});
