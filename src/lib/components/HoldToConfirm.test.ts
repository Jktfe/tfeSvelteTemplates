import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HoldToConfirm from './HoldToConfirm.svelte';

// Our test browser has no pointer capture.
HTMLElement.prototype.releasePointerCapture ??= () => {};

// Real presses, touches and colours are tested in real browsers: tests/hold-to-confirm.spec.ts

describe('HoldToConfirm', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	function setup(props = {}) {
		const onConfirm = vi.fn();
		const view = render(HoldToConfirm, { onConfirm, ...props });
		const button = screen.getByRole('button');
		const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
		return {
			...view,
			onConfirm,
			button,
			wait,
			status: () => screen.getByRole('status').textContent,
			down: () => fireEvent.pointerDown(button, { button: 0, pointerId: 1 }),
			up: () => fireEvent.pointerUp(button, { button: 0, pointerId: 1 })
		};
	}

	it('confirms once, after the full time', async () => {
		const { down, up, wait, onConfirm, status } = setup();
		await down();
		await wait(1499);
		expect(onConfirm).not.toHaveBeenCalled();
		await wait(1);
		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(status()).toBe('Done');
		await up();
		await wait(5000);
		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(status()).toBe('');
	});

	it('letting go early changes nothing, and does not count as a first press', async () => {
		const { down, up, wait, onConfirm, status } = setup();
		await down();
		await wait(1000);
		await up();
		expect(status()).toBe('');
		await wait(600);
		await down();
		await wait(100);
		await up();
		expect(onConfirm).not.toHaveBeenCalled();
		expect(status()).toBe('Press again to confirm');
	});

	it('a quick press asks for another, and the second one confirms', async () => {
		const { down, up, wait, onConfirm } = setup();
		for (const pause of [800, 0]) {
			await down();
			await wait(100);
			await up();
			await wait(pause);
		}
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});

	it('a double-click is not two presses, and the offer runs out', async () => {
		const { down, up, wait, onConfirm, status } = setup();
		const quick = async () => {
			await down();
			await wait(50);
			await up();
		};
		await quick();
		await wait(50);
		await quick();
		expect(onConfirm).not.toHaveBeenCalled();
		await wait(5100);
		expect(status()).toBe('');
		await quick();
		expect(onConfirm).not.toHaveBeenCalled();
	});

	it('a long press that is let go withdraws the offer', async () => {
		const { down, up, wait, onConfirm } = setup();
		for (const hold of [100, 1000, 100]) {
			await down();
			await wait(hold);
			await up();
			await wait(600);
		}
		expect(onConfirm).not.toHaveBeenCalled();
	});

	it('works with the clicks that screen readers send', async () => {
		const { button, wait, onConfirm, status } = setup();
		await fireEvent.click(button, { detail: 0 });
		expect(status()).toBe('Press again to confirm');
		await wait(1000);
		await fireEvent.click(button, { detail: 0 });
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});

	it.each(['Enter', ' '])('can be held with the %j key', async (key) => {
		const { button, wait, onConfirm } = setup();
		await fireEvent.keyDown(button, { key });
		await fireEvent.keyDown(button, { key, repeat: true });
		await wait(1500);
		await fireEvent.keyDown(button, { key, repeat: true });
		await wait(5000);
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});

	it.each([
		['the pointer slides off', (b: HTMLElement) => fireEvent.pointerLeave(b)],
		['the browser takes over the touch', (b: HTMLElement) => fireEvent.pointerCancel(b)],
		['the button loses focus', (b: HTMLElement) => fireEvent.blur(b)]
	])('cancels if %s', async (_, happen) => {
		const { button, down, wait, onConfirm } = setup();
		await down();
		await wait(1000);
		await happen(button);
		await wait(3000);
		expect(onConfirm).not.toHaveBeenCalled();
	});

	it('cancels if it is disabled, or removed, while held', async () => {
		const first = setup();
		await first.down();
		await first.rerender({ disabled: true });
		await first.wait(3000);
		expect(first.onConfirm).not.toHaveBeenCalled();
		first.unmount();

		const second = setup();
		await second.down();
		second.unmount();
		await second.wait(3000);
		expect(second.onConfirm).not.toHaveBeenCalled();
	});

	it('ignores a right-click', async () => {
		const { button, wait, onConfirm } = setup();
		await fireEvent.pointerDown(button, { button: 2 });
		await wait(3000);
		expect(onConfirm).not.toHaveBeenCalled();
	});
});
