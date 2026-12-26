import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import PhotoCube from './PhotoCube.svelte';

const photo = (alt: string) => ({ src: '/x.webp', alt });

test('two pictures have buttons to change them', () => {
	render(PhotoCube, { photos: [photo('Cat'), photo('Dog')] });
	expect(screen.getAllByRole('button')).toHaveLength(2);
});

test('one picture fills every side, and has no buttons', () => {
	render(PhotoCube, { photos: [photo('Cat')] });
	expect(screen.getAllByRole('img')).toHaveLength(6);
	expect(screen.queryAllByRole('button')).toHaveLength(0);
	expect(screen.getByRole('status').textContent).not.toContain('of 6');
});

test('no pictures is fine too', () => {
	render(PhotoCube, { photos: [] });
	expect(screen.queryAllByRole('img')).toHaveLength(0);
	expect(screen.queryAllByRole('button')).toHaveLength(0);
});
