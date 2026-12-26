/* The haunted hotel's guest book: 10,000 people, the same ones every time. Some of them never checked out. */

export interface Guest {
	id: number;
	name: string;
	room: string;
	arrived: string;
	left: string;
	bill: number;
	mood: string;
}

export const MOODS = ['Happy', 'Cold', 'Lost', 'Hungry', 'Screaming', 'See-through'] as const;

const FIRST = ['Ada', 'Bertie', 'Clara', 'Dmitri', 'Edith', 'Femi', 'Grace', 'Hugo', 'Ines', 'Jun', 'Kofi', 'Leila', 'Mabel', 'Nadia', 'Otto', 'Pearl', 'Quentin', 'Rosa', 'Silas', 'Tomasz', 'Uma', 'Victor', 'Winifred', 'Yusuf', 'Zelda'];
const LAST = ['Ash', 'Blackwood', 'Crumb', 'Dalgleish', 'Eversley', 'Fogg', 'Grimshaw', 'Hollow', 'Inkpen', 'Jolly', 'Kettle', 'Lament', 'Moss', 'Nightingale', 'Oakes', 'Pumphrey', 'Quill', 'Rook', 'Shivers', 'Thistle', 'Underhill', 'Vane', 'Wick', 'Yarrow'];
const DAY = 86_400_000;
const TODAY = Date.UTC(2026, 11, 25);

/** Numbers that look random, but come out the same on the server and in the browser. */
function dice(seed: number) {
	return () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
}

export function guestBook(howMany = 10_000): Guest[] {
	const roll = dice(1313);
	const pick = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
	const day = (time: number) => new Date(time).toISOString().slice(0, 10); // These times are all UTC, so this is safe.

	return Array.from({ length: howMany }, (_, i) => {
		const stayed = i === 0 || roll() < 0.03;
		const arrived = stayed ? Date.UTC(1700, 0, 1) + Math.floor(roll() * 80_000) * DAY : TODAY - Math.ceil(20 + roll() * 9000) * DAY;
		const nights = stayed ? Math.round((TODAY - arrived) / DAY) : 1 + Math.floor(roll() * 9);
		return {
			id: i + 1,
			name: `${pick(FIRST)} ${pick(LAST)}`,
			room: `Room ${1 + Math.floor(roll() * 400)}`,
			arrived: day(arrived),
			left: stayed ? '' : day(arrived + nights * DAY),
			bill: nights * 80,
			mood: stayed ? 'See-through' : pick(MOODS.slice(0, 5))
		};
	});
}
