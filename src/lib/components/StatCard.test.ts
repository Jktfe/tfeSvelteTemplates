import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import StatCard, { type StatCardProps } from './StatCard.svelte';

const card = (props: StatCardProps) => render(StatCard, props).container.querySelector('.stat-card')!;
const tidy = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();
/** What a screen reader gets: everything except the decorations. */
function heard(el: Element) {
	const copy = el.cloneNode(true) as Element;
	copy.querySelectorAll('[aria-hidden]').forEach((hidden) => hidden.remove());
	return tidy(copy);
}
const change = (delta: string, good?: 'up' | 'down') => card({ title: 'T', value: 1, delta, good }).querySelector('.change')!;

describe('StatCard', () => {
	it('says each thing once', () => {
		const el = card({ title: 'Revenue', value: '£12,450', delta: '8.2%', deltaLabel: 'vs last week' });
		expect(heard(el)).toBe('Revenue £12,450 Up 8.2% vs last week (good)');
	});

	it('has no heading, so a row of cards leaves the page outline alone', () => {
		expect(card({ title: 'T', value: 1 }).querySelector('h1, h2, h3, h4, h5, h6')).toBeNull();
	});

	it('gives numbers commas, in British English unless told otherwise', () => {
		expect(heard(card({ title: 'T', value: 4271 }))).toBe('T 4,271');
		expect(heard(card({ title: 'T', value: 4271.5, locale: 'de-DE' }))).toBe('T 4.271,5');
	});

	it.each(['-12%', '−12%'])('reads %s as down', (delta) => {
		expect(heard(change(delta))).toBe('Down 12%');
	});

	it('knows when down is good', () => {
		expect(change('-12%', 'down').classList.contains('good')).toBe(true);
		expect(change('+3', 'down').classList.contains('bad')).toBe(true);
	});

	it('shows good and bad with a mark, as well as a colour', () => {
		expect(tidy(change('5'))).toContain('✓');
		expect(tidy(change('-5'))).toContain('✕');
	});

	it.each(['0%', '0.0%', '-0%', '£0'])('calls %s no change, without arrow or judgement', (delta) => {
		const el = change(delta);
		expect(tidy(el)).toBe('No change');
		expect(el.className).not.toMatch(/good|bad/);
	});

	it('shows words with no number in them as they are', () => {
		const el = change('new');
		expect(tidy(el)).toBe('new');
		expect(el.className).not.toMatch(/good|bad/);
	});

	it.each(['year-on-year 3%', 'new in 2024', 'about-turn: 5'])('leaves %s as words, as it does not start with a number', (delta) => {
		const el = change(delta);
		expect(tidy(el)).toBe(delta);
		expect(el.className).not.toMatch(/good|bad/);
	});

	it.each([['-£200', 'Down £200'], ['£-200', 'Down £200'], ['+£40', 'Up £40'], ['$ 5k', 'Up $ 5k'], ['.5%', 'Up .5%']])('reads %s as %s', (delta, words) => {
		expect(heard(change(delta))).toBe(words);
	});

	it('takes a plain number from a database', () => {
		expect(heard(card({ title: 'T', value: 1, delta: -8.2 }).querySelector('.change')!)).toBe('Down 8.2');
		expect(heard(card({ title: 'T', value: 1, delta: 1200 }).querySelector('.change')!)).toBe('Up 1,200');
	});

	it.each([null, undefined, NaN])('shows no change at all for %s', (delta) => {
		expect(card({ title: 'T', value: 1, delta }).querySelector('.footer')).toBeNull();
	});

	it.each(['–12%', '—12%'])('reads the longer dash in %s as down', (delta) => {
		expect(heard(change(delta))).toBe('Down 12%');
	});

	it('keeps the label when there is no change to show', () => {
		expect(heard(card({ title: 'T', value: 1, deltaLabel: 'since Tuesday' }))).toBe('T 1 since Tuesday');
	});
});
