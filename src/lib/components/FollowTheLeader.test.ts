import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import FollowTheLeader, { type FollowTheLeaderProps } from './FollowTheLeader.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>A pond</p>' }));

function show(props: Partial<FollowTheLeaderProps> = {}) {
	const { container } = render(FollowTheLeader, { children, followers: ['🦆', '🐥', '🐥'], ...props });
	return { section: container.querySelector('.follow-the-leader')!, parade: container.querySelector<HTMLElement>('.tfe-parade')! };
}

describe('FollowTheLeader', () => {
	it('puts everybody in line, behind the leader', () => {
		const { parade } = show();
		expect([...parade.children].map((one) => one.textContent)).toEqual(['🦆', '🐥', '🐥']);
		expect([...parade.children].map((one) => (one as HTMLElement).style.getPropertyValue('--place'))).toEqual(['0', '1', '2']);
	});

	it('is only decoration, so screen readers skip it', () => {
		const { section, parade } = show();
		expect(parade).toHaveAttribute('aria-hidden', 'true');
		expect(section.querySelector('p')!.closest('[aria-hidden]')).toBeNull();
	});

	it('faces the way the hand went, but not for a tiny wobble', async () => {
		const { section, parade } = show();
		const way = () => parade.style.getPropertyValue('--way');
		for (const [x, facing] of [[200, '1'], [195, '1'], [150, '-1'], [156, '-1'], [170, '1']] as const) {
			await fireEvent.pointerMove(section, { clientX: x, clientY: 50 });
			expect(way()).toBe(facing);
		}
	});

	it('draws a follower that is a snippet, among ones that are words', () => {
		const drawing = createRawSnippet(() => ({ render: () => '<svg class="duck"></svg>' }));
		const { parade } = show({ followers: [drawing, 'quack'] });
		expect(parade.children[0].querySelector('svg.duck')).not.toBeNull();
		expect(parade.children[1].textContent).toBe('quack');
	});

	it('copes with nobody at all', () => {
		expect(show({ followers: [] }).parade.children).toHaveLength(0);
	});
});
