import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import PhotoRing from './PhotoRing.svelte';

const photo = (alt: string) => ({ src: '/x.webp', alt });

test('two pictures have buttons to change them', () => {
	render(PhotoRing, { photos: [photo('Cat'), photo('Dog')] });
	expect(screen.getAllByRole('button')).toHaveLength(2);
});

test('one picture has no buttons, because there is nothing to change to', () => {
	render(PhotoRing, { photos: [photo('Cat')] });
	expect(screen.queryAllByRole('button')).toHaveLength(0);
	expect(screen.getByRole('status').textContent).toContain('Cat');
});

test('no pictures is fine too', () => {
	render(PhotoRing, { photos: [] });
	expect(screen.queryAllByRole('img')).toHaveLength(0);
});
