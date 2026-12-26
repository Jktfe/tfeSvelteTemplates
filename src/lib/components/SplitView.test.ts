import { render, fireEvent, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import Harness from './SplitViewTestHarness.test.svelte';

describe('SplitView', () => {
	it('gives the range a name, percentage and limits', () => {
		render(Harness);
		const input = screen.getByLabelText('Inbox width') as HTMLInputElement;
		expect([input.min, input.value, input.max]).toEqual(['20', '40', '80']);
		expect(input.getAttribute('aria-valuetext')).toBe('40%');
	});
	it('leaves Alt+Left to the browser', async () => {
		render(Harness);
		const input = screen.getByLabelText('Inbox width') as HTMLInputElement;
		const allowed = await fireEvent.keyDown(input, { key: 'ArrowLeft', altKey: true });
		expect([allowed, input.value]).toEqual([true, '40']);
	});
	it.each([
		[12, 20],
		[42.8, 43],
		[105, 80]
	])('shows the same share in the range and grid after loading %s', async (initial, expected) => {
		const { container } = render(Harness, { props: { initial } });
		await fireEvent.click(screen.getByText('Load'));
		const input = screen.getByLabelText('Inbox width') as HTMLInputElement;
		expect(input.valueAsNumber).toBe(expected);
		expect(input.getAttribute('aria-valuetext')).toBe(expected + '%');
		expect(
			container.querySelector<HTMLElement>('.split-view')?.style.getPropertyValue('--split-tracks')
		).toBe(expected + 'fr 44px ' + (100 - expected) + 'fr');
	});
	it('reports edits and folding to the parent and remembers the share', async () => {
		render(Harness);
		await fireEvent.input(screen.getByLabelText('Inbox width'), { target: { value: '58' } });
		expect(screen.getByText('58 open')).toBeTruthy();
		await fireEvent.click(screen.getByLabelText('First pane'));
		expect(screen.getByText('58 closed')).toBeTruthy();
		expect(screen.queryByLabelText('Inbox width')).toBeNull();
		await fireEvent.click(screen.getByLabelText('First pane'));
		expect(screen.getByLabelText('Inbox width').getAttribute('aria-valuetext')).toBe('58%');
	});
});
