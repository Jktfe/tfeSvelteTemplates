import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import AnimatedBeam from './AnimatedBeam.svelte';

const nodes = [
	{ id: 'hen', x: 10, y: 20, icon: '🐔', label: 'Hen' },
	{ id: 'egg', x: 90, y: 20, icon: '🥚', label: 'Egg' }
];
const lines = (container: HTMLElement) => [...container.querySelectorAll('.track')].map((line) => line.getAttribute('d'));

test('screen readers get a list that says what leads to what', () => {
	render(AnimatedBeam, { nodes, links: [{ from: 'hen', to: 'egg' }] });
	const [hen, egg] = screen.getAllByRole('listitem');
	expect(hen).toHaveTextContent('Hen goes to Egg');
	expect(egg).not.toHaveTextContent('goes to');
});

test('only the things a light reaches will jump', () => {
	const { container } = render(AnimatedBeam, { nodes, links: [{ from: 'hen', to: 'egg' }] });
	expect([...container.querySelectorAll('.lands')].map((icon) => icon.textContent)).toEqual(['🥚']);
});

test("a link to something that isn't there is left out", () => {
	const { container } = render(AnimatedBeam, { nodes, links: [{ from: 'hen', to: 'egg' }, { from: 'hen', to: 'fox' }] });
	expect(lines(container)).toHaveLength(1);
});

test('light going both ways gets two different lines', () => {
	const { container } = render(AnimatedBeam, { nodes, links: [{ from: 'hen', to: 'egg' }, { from: 'egg', to: 'hen' }] });
	const [there, back] = lines(container).map((line) => Number(line!.match(/Q[\d.]+ (-?[\d.]+)/)![1]));
	expect(there).toBeLessThan(20); // Over the top,
	expect(back).toBeGreaterThan(20); // and back underneath.
});

test('a node can be a picture, and is still named when it has no label', () => {
	const { container } = render(AnimatedBeam, {
		nodes: [
			{ id: 'a', x: 20, y: 20, image: '/sea.webp', label: 'The sea' },
			{ id: 'b', x: 80, y: 20, icon: 'B' }
		],
		links: [{ from: 'a', to: 'b' }]
	});
	const picture = container.querySelector('.icon img')!;
	expect(picture.getAttribute('src')).toBe('/sea.webp');
	expect(picture.getAttribute('alt')).toBe('');
});
