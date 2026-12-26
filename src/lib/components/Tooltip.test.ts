// jsdom has no popover or layout, so these tests cover the wiring:
// when the tip is asked to open or close, and what a screen reader is told.
// Placement, delays and flipping are the browser's job: see tests/tooltip.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import Tooltip from './Tooltip.svelte';

const button = createRawSnippet(() => ({ render: () => '<button>Save</button>' }));
const toggle = vi.fn();

beforeEach(() => {
	toggle.mockClear();
	HTMLElement.prototype.togglePopover = toggle;
});
afterEach(() => {
	Reflect.deleteProperty(HTMLElement.prototype, 'togglePopover');
});

function setup(props = {}) {
	const { container } = render(Tooltip, { text: 'Save your changes', children: button, ...props });
	return {
		wrapper: container.querySelector<HTMLElement>('.tfe-tooltip')!,
		tip: container.querySelector<HTMLElement>('.tip')!,
		trigger: screen.getByRole('button')
	};
}

describe('Tooltip', () => {
	it('opens on hover and closes when the pointer leaves', async () => {
		const { wrapper, tip } = setup();
		await fireEvent.pointerEnter(wrapper);
		expect(tip).toHaveClass('open');
		expect(toggle).toHaveBeenLastCalledWith(true);
		await fireEvent.pointerLeave(wrapper);
		expect(tip).not.toHaveClass('open');
		expect(toggle).toHaveBeenLastCalledWith(false);
	});

	it('stays open for keyboard focus after the pointer leaves', async () => {
		const { wrapper, tip } = setup();
		await userEvent.tab();
		expect(tip).toHaveClass('open');
		await fireEvent.pointerEnter(wrapper);
		await fireEvent.pointerLeave(wrapper);
		expect(tip).toHaveClass('open');
		await userEvent.tab();
		expect(tip).not.toHaveClass('open');
	});

	it('closes on Escape, whether hovered, focused or both', async () => {
		const { wrapper, tip } = setup();
		await userEvent.tab();
		await fireEvent.pointerEnter(wrapper);
		await fireEvent.keyDown(document.body, { key: 'a' });
		expect(tip).toHaveClass('open');
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		expect(tip).not.toHaveClass('open');
	});

	it('still opens in a browser without popovers', async () => {
		Reflect.deleteProperty(HTMLElement.prototype, 'togglePopover');
		const { wrapper, tip } = setup();
		await fireEvent.pointerEnter(wrapper);
		expect(tip).toHaveClass('open');
	});

	it('describes the button itself, so a screen reader reads the hint', () => {
		const { tip, trigger } = setup();
		expect(tip).toHaveAttribute('role', 'tooltip');
		expect(trigger).toHaveAttribute('aria-describedby', tip.id);
		expect(trigger).toHaveAccessibleDescription('Save your changes');
	});

	it('keeps a description the button already had', () => {
		const described = createRawSnippet(() => ({
			render: () => '<button aria-describedby="price">Buy</button>'
		}));
		const { trigger } = setup({ children: described, id: 'hint' });
		expect(trigger).toHaveAttribute('aria-describedby', 'price hint');
	});

	it('passes the delays to CSS', () => {
		const { tip } = setup({ showDelay: 800, hideDelay: 150 });
		expect(tip.style.getPropertyValue('--show-delay')).toBe('800ms');
		expect(tip.style.getPropertyValue('--hide-delay')).toBe('150ms');
	});

	it('shows markup from the tip snippet instead of text', () => {
		const rich = createRawSnippet(() => ({ render: () => '<strong>Pro tip</strong>' }));
		const { tip } = setup({ tip: rich });
		expect(tip.querySelector('strong')).toHaveTextContent('Pro tip');
		expect(tip).not.toHaveTextContent('Save your changes');
	});

	it('gives each tooltip its own id', () => {
		const first = setup().tip.id;
		document.body.innerHTML = '';
		expect(first).toBeTruthy();
		const { container } = render(Tooltip, { text: 'Another', id: 'mine' });
		expect(container.querySelector('.tip')).toHaveAttribute('id', 'mine');
	});
});
