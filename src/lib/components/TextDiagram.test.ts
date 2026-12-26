import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import TextDiagram from './TextDiagram.svelte';

const text = 'flowchart TD\n A[Kettle] --> B[Tea]';

describe('TextDiagram', () => {
	it('draws the words', () => {
		render(TextDiagram, { text, label: 'Making tea' });
		const group = screen.getByRole('group', { name: 'Making tea' });
		expect(group.querySelector('svg')?.textContent).toContain('Kettle');
		expect(screen.getByRole('status').textContent).toBe('');
	});

	it('keeps the last drawing while a line is unfinished, and says which one', async () => {
		const { container, rerender } = render(TextDiagram, { text });
		await rerender({ text: 'flowchart TD\n A[Kettle] --> B[Te' });
		expect(container.querySelector('svg')?.textContent).toContain('Tea');
		expect(screen.getByRole('status').textContent).toBe("Line 2 doesn't make sense yet.");
	});

	it('says how to start when it is empty', () => {
		const { container } = render(TextDiagram, { text: '' });
		expect(container.querySelector('svg')).toBeNull();
		expect(screen.getByRole('status').textContent).toContain('flowchart TD');
	});
});
