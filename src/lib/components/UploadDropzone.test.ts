import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import UploadDropzone, { isAccepted, sizeInWords } from './UploadDropzone.svelte';

const file = (name: string, type = '') => new File(['x'], name, { type });

describe('isAccepted', () => {
	it.each([
		['', file('anything.xyz'), true],
		['*/*', file('cat.png', 'image/png'), true],
		['*/*', file('no-type'), true],
		['image/*', file('cat.png', 'image/png'), true],
		['image/*', file('song.mp3', 'audio/mpeg'), false],
		['image/*', file('sneaky', 'imagery/png'), false],
		['.pdf', file('SCAN.PDF'), true],
		['.pdf', file('pdf'), false],
		['application/pdf', file('scan', 'application/pdf'), true],
		[' image/* , .PDF ', file('scan.pdf'), true],
		['image/*,.pdf', file('holiday.mov', 'video/quicktime'), false]
	])('accept="%s"', (accept, given, expected) => {
		expect(isAccepted(given, accept)).toBe(expected);
	});
});

describe('sizeInWords', () => {
	it.each([
		[0, '0 bytes'],
		[20, '20 bytes'],
		[84_000, '84 KB'],
		[10_000_000, '10 MB'],
		[10_000_001, '10.1 MB'], // Not "10 MB", when the limit is 10 MB.
		[2_000_000_000, '2 GB'],
		[5_000_000_000_000, '5000 GB']
	])('%i', (bytes, words) => {
		expect(sizeInWords(bytes)).toBe(words);
	});
});

describe('UploadDropzone', () => {
	it('is a real file box, set up for a form', () => {
		render(UploadDropzone, { label: 'Your CV', accept: '.pdf', name: 'cv', required: true });
		const box = screen.getByLabelText<HTMLInputElement>(/Your CV/, { selector: 'input' });
		expect(box).toMatchObject({ type: 'file', name: 'cv', accept: '.pdf', required: true, multiple: true });
		expect(screen.getByText('Up to 8 files, 10 MB each.')).toBeInTheDocument();
	});

	it('takes one at a time with maxFiles={1}', () => {
		render(UploadDropzone, { maxFiles: 1 });
		expect(screen.getByLabelText<HTMLInputElement>(/Add files/, { selector: 'input' }).multiple).toBe(false);
		expect(screen.getByText('One file, 10 MB.')).toBeInTheDocument();
	});
});
