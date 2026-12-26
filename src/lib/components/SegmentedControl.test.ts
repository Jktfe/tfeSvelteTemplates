import { createRawSnippet } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import SegmentedControl from './SegmentedControl.svelte';

// Arrow keys, the highlight and right to left need a real browser: see tests/segmented-control.spec.ts.

const options = [
	{ value: 'jam', label: 'Jam first' },
	{ value: 'cream', label: 'Cream first' },
	{ value: 'both', label: 'Both at once', disabled: true }
];
const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name });

it('is a named group of radio buttons, with one picked', () => {
	render(SegmentedControl, { label: 'Scone', options, value: 'cream' });
	expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Scone');
	expect(screen.getAllByRole('radio')).toHaveLength(3);
	expect(radio('Cream first')).toBeChecked();
	expect(radio('Jam first')).not.toBeChecked();
});

it('picks nothing if you haven’t chosen, or the value isn’t there', () => {
	const { unmount } = render(SegmentedControl, { label: 'Scone', options });
	expect(document.querySelector(':checked')).toBeNull();
	unmount();
	render(SegmentedControl, { label: 'Scone', options, value: 'butter' });
	expect(document.querySelector(':checked')).toBeNull();
});

it('picks the one you press, but not one that’s switched off', async () => {
	render(SegmentedControl, { label: 'Scone', options, value: 'cream' });
	await userEvent.click(screen.getByText('Jam first'));
	expect(radio('Jam first')).toBeChecked();
	await userEvent.click(screen.getByText('Both at once'));
	expect(radio('Both at once')).toBeDisabled();
	expect(radio('Jam first')).toBeChecked();
});

it('follows a value changed from outside', async () => {
	const { rerender } = render(SegmentedControl, { label: 'Scone', options, value: 'cream' });
	await rerender({ value: 'jam' });
	expect(radio('Jam first')).toBeChecked();
	await rerender({ value: '' });
	expect(document.querySelector(':checked')).toBeNull();
});

it('keeps two on a page apart when neither has a name', async () => {
	render(SegmentedControl, { label: 'First', options, value: 'jam' });
	render(SegmentedControl, { label: 'Second', options, value: 'jam' });
	await userEvent.click(screen.getAllByText('Cream first')[1]);
	const picked = screen.getAllByRole<HTMLInputElement>('radio').filter((r) => r.checked);
	expect(picked.map((r) => r.value)).toEqual(['jam', 'cream']);
});

it('still has a name when a choice is only a picture', () => {
	const choice = createRawSnippet(() => ({ render: () => '<svg></svg>' }));
	render(SegmentedControl, { label: 'Scone', options, choice });
	expect(radio('Jam first')).toBeInTheDocument();
});

for (const start of ['cream', '']) {
	it(`a reset goes back to ${start || 'nothing'}, whichever way round they are`, async () => {
		const form = document.body.appendChild(document.createElement('form'));
		render(SegmentedControl, { props: { label: 'Scone', name: 'scone', options: options.slice(0, 2), value: start }, target: form });
		for (const pick of ['Jam first', 'Cream first']) {
			await userEvent.click(screen.getByText(pick));
			expect(new FormData(form).get('scone')).toBe(pick === 'Jam first' ? 'jam' : 'cream');
			form.reset();
			await new Promise((resolve) => setTimeout(resolve));
			expect(new FormData(form).get('scone')).toBe(start || null);
		}
		form.remove();
	});
}
