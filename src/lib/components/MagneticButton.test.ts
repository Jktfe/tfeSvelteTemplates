import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test, vi } from 'vitest';
import MagneticButton from './MagneticButton.svelte';

// How it moves needs a real page, so that's tested in tests/magneticbutton.spec.ts.
test('the button inside still works as a button', async () => {
	const click = vi.fn();
	const children = createRawSnippet(() => ({ render: () => '<button>Pick me!</button>' }));
	render(MagneticButton, { children });
	const button = screen.getByRole('button', { name: 'Pick me!' });
	button.addEventListener('click', click);
	await fireEvent.click(button);
	expect(click).toHaveBeenCalledOnce();
});
