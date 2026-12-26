import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, it } from 'vitest';
import MeshGradient from './MeshGradient.svelte';

const children = createRawSnippet(() => ({ render: () => '<h1>Hello</h1>' }));

it('fills the back with the first colour, and makes a pool of each of the others', () => {
	const { container, getByRole } = render(MeshGradient, { colors: ['black', 'red', 'blue'], children });
	expect(container.querySelector<HTMLElement>('.mesh')!.style.backgroundColor).toBe('black');
	const pools = [...container.querySelectorAll<HTMLElement>('.pools span')];
	expect(pools.map((pool) => pool.style.getPropertyValue('--color'))).toEqual(['red', 'blue']);
	expect(getByRole('heading', { name: 'Hello' })).toBeTruthy();
});

it('copes with one colour, or none', () => {
	for (const colors of [['black'], []]) {
		const { container, unmount } = render(MeshGradient, { colors, children });
		expect(container.querySelectorAll('.pools span')).toHaveLength(0);
		unmount();
	}
});
