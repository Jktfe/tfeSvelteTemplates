import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import DomeGallery from './DomeGallery.svelte';

// Spinning, swiping and the large picture are tested in tests/domegallery.spec.ts.
const photos = (count: number) => Array.from({ length: count }, (_, i) => ({ src: `/${i}.jpg`, alt: `Picture ${i}` }));

test('the globe is covered, but you only hear about each picture once', () => {
	const { container } = render(DomeGallery, { photos: photos(7), label: 'Holiday' });
	expect(container.querySelectorAll('li')).toHaveLength(136);
	expect(screen.getAllByRole('button', { name: /^Picture/ })).toHaveLength(7);
	expect(container.querySelectorAll('li button:not([tabindex="-1"])')).toHaveLength(7);
	expect(screen.getByRole('group', { name: 'Holiday' })).toBeInTheDocument();
});

test.each([1, 2, 5, 24, 135, 136, 137, 300])('with %i pictures, every one is on the globe', (count) => {
	const { container } = render(DomeGallery, { photos: photos(count) });
	expect(new Set([...container.querySelectorAll('li img')].map((img) => img.getAttribute('src'))).size).toBe(count);
	expect(container.querySelectorAll('li:not(.repeat)')).toHaveLength(count);
});

test.each([5, 9, 10, 18, 20, 24])('with %i pictures, no two the same are side by side', (count) => {
	const { container } = render(DomeGallery, { photos: photos(count) });
	const radians = Math.PI / 180;
	const places = [...container.querySelectorAll('li')].map((li) => {
		const [across, up] = ['--across', '--up'].map((name) => parseFloat(li.style.getPropertyValue(name)) * radians);
		return {
			src: li.querySelector('img')!.getAttribute('src'),
			point: [Math.cos(up) * Math.sin(across), Math.sin(up), Math.cos(up) * Math.cos(across)]
		};
	});
	const angle = (a: number[], b: number[]) => Math.acos(Math.min(1, a.reduce((sum, n, i) => sum + n * b[i], 0))) / radians;
	const touching = places.flatMap((a, i) => places.slice(i + 1).filter((b) => a.src === b.src && angle(a.point, b.point) < 20));
	expect(touching).toEqual([]);
});

test('with no pictures, nothing breaks', () => {
	const { container } = render(DomeGallery, { photos: [] });
	expect(container.querySelectorAll('li')).toHaveLength(0);
});
