import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import FilterChips from './FilterChips.svelte';

// Colours, sizes, focus rings and real resets need a real browser: see tests/filterchips.spec.ts.

const options = ['Alive', { value: 'music', label: 'Musical', count: 5 }, 'Wet'];
const chip = (name: string | RegExp) => screen.getByRole<HTMLInputElement>('checkbox', { name });

it('is a named group of check boxes', () => {
	render(FilterChips, { label: 'Only show', options, selected: ['music'] });
	expect(screen.getByRole('group')).toHaveAccessibleName('Only show');
	expect(screen.getAllByRole('checkbox')).toHaveLength(3);
	expect(chip('Musical 5')).toBeChecked();
	expect(chip('Alive')).not.toBeChecked();
});

it('chooses several, and lets go of one', async () => {
	render(FilterChips, { label: 'Only show', options });
	await userEvent.click(chip('Wet'));
	await userEvent.click(chip('Alive'));
	expect(chip('Wet')).toBeChecked();
	expect(chip('Alive')).toBeChecked();
	await userEvent.click(chip('Wet'));
	expect(chip('Wet')).not.toBeChecked();
	expect(chip('Alive')).toBeChecked();
});

it('clears them all, and moves the keyboard to the first chip', async () => {
	render(FilterChips, { label: 'Only show', options, selected: ['Alive', 'Wet'] });
	await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
	for (const box of screen.getAllByRole('checkbox')) expect(box).not.toBeChecked();
	expect(chip('Alive')).toHaveFocus();
});

it('follows the page when it changes what is chosen', async () => {
	const { rerender } = render(FilterChips, { label: 'Only show', options, selected: ['Alive'] });
	await rerender({ selected: ['Wet'] });
	expect(chip('Alive')).not.toBeChecked();
	expect(chip('Wet')).toBeChecked();
});

it('shows a count of nought', () => {
	render(FilterChips, { label: 'Only show', options: [{ value: 'a', label: 'Alive', count: 0 }] });
	expect(chip('Alive 0')).toBeInTheDocument();
});
