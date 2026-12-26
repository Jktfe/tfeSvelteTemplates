// Draws the seven places in static/img/demo, in fine gold line on dark ink.
// Run: node scripts/demo-art.mjs
// A small drawing script, easier to read without type notes.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../static/img/demo/', import.meta.url);
mkdirSync(out, { recursive: true });

const INK = '#10151f';
const GOLD = '#d9b45b';
const PALE = '#f4f1ea';

const line = (d, width = 2.4, colour = GOLD, opacity = 1) =>
	`<path d="${d}" stroke="${colour}" stroke-width="${width}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
// Filled with the night, so it hides whatever is drawn behind it.
const solid = (d, width = 2.4, colour = GOLD) => `<path d="${d}" stroke="${colour}" stroke-width="${width}" fill="${INK}"/>`;
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const many = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

// The same "random" numbers every run, so the files only change when the drawing does.
let seed = 11;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const between = (from, to) => Math.round(from + random() * (to - from));

const stars = (count, depth) =>
	many(count, () => `<circle cx="${between(10, 790)}" cy="${between(10, depth)}" r="${(0.7 + random()).toFixed(1)}" fill="${PALE}" opacity="${(0.25 + random() * 0.5).toFixed(2)}"/>`);
const moon = (x, y, r) => solid(circle(x, y, r), 2.4, PALE) + line(circle(x, y, r + 9), 1, PALE, 0.35);
// Water: short strokes, further apart and longer as they come nearer.
const water = (top, colour = GOLD) => {
	let shapes = '';
	for (let y = top, step = 7; y < 596; y += step, step += 1.2) {
		for (let x = between(-30, 30); x < 800; x += between(50, 120)) {
			const w = between(14, 20 + (y - top) / 4);
			shapes += line(`M${x} ${Math.round(y)}q${w / 2} -3 ${w} 0`, 1.4, colour, 0.65);
		}
	}
	return shapes;
};
// A wall of small lit and unlit windows.
const windows = (x, y, columns, rows, dx = 11, dy = 14) =>
	many(columns * rows, (i) => line(`M${x + (i % columns) * dx} ${y + Math.floor(i / columns) * dy}v6`, 2.4, random() < 0.3 ? PALE : GOLD, random() < 0.3 ? 0.9 : 0.45));

const save = (name, body) =>
	writeFileSync(
		new URL(`${name}.svg`, out),
		`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0h800v600H0z" fill="${INK}"/>${body}</svg>\n`
	);

/* ── Mumbai: the Gateway of India, from the harbour ── */

const pointedArch = (x, base, w, h) => `M${x} ${base}v${-h * 0.62}q0 ${-h * 0.26} ${w / 2} ${-h * 0.38}q${w / 2} ${h * 0.12} ${w / 2} ${h * 0.38}v${h * 0.62}`;
const turret = (x, top) =>
	solid(box(x - 17, top, 34, 430 - top)) +
	line(`M${x - 22} ${top}h44M${x - 22} ${top + 7}h44M${x - 17} ${top + 70}h34M${x - 17} ${top + 140}h34`) +
	solid(`M${x - 15} ${top}v-18h30v18`) +
	solid(`M${x - 17} ${top - 18}q-4-26 17-34q21 8 17 34z`) +
	line(`M${x} ${top - 52}v-16M${x - 7} ${top - 18}v18M${x} ${top - 18}v18M${x + 7} ${top - 18}v18`, 1.6) +
	line(pointedArch(x - 8, top + 55, 16, 34) + pointedArch(x - 8, top + 125, 16, 34), 1.6);
save(
	'mumbai',
	stars(60, 260) +
		moon(660, 110, 34) +
		solid(box(148, 270, 504, 160)) +
		line('M148 282h504M148 290h504') +
		many(50, (i) => line(`M${153 + i * 10} 282v8`, 1.2)) +
		solid(box(300, 172, 200, 258)) +
		line('M294 172h212M294 182h212M300 204h200M286 160h228v12') +
		many(20, (i) => line(`M${305 + i * 10} 182v22`, 1.2)) +
		many(14, (i) => line(`M${292 + i * 16} 160v-10q4-7 8 0v10`, 1.4)) +
		line(pointedArch(336, 430, 128, 200), 3.2) +
		line(pointedArch(348, 430, 104, 182), 1.6) +
		line(pointedArch(360, 430, 80, 164), 1.2) +
		// Stone lattice either side of the arch.
		many(12, (i) => line(`M${306 + (i % 2) * 14} ${220 + Math.floor(i / 2) * 14}l10 10m0-10l-10 10M${470 + (i % 2) * 14} ${220 + Math.floor(i / 2) * 14}l10 10m0-10l-10 10`, 1)) +
		[170, 228, 530, 588].map((x) => line(pointedArch(x, 430, 42, 100), 2.4) + line(pointedArch(x + 8, 430, 26, 84), 1.2) + windows(x + 8, 302, 4, 1, 9)).join('') +
		turret(284, 176) +
		turret(516, 176) +
		turret(146, 250) +
		turret(654, 250) +
		line('M60 430h680M80 440h640M110 450h580') +
		// Two boats waiting for passengers.
		[[120, 500], [640, 520]].map(([x, y]) => solid(`M${x - 56} ${y}q56 20 112 0l-16 20h-80z`) + line(`M${x - 8} ${y + 9}v-62l34 44h-34M${x - 40} ${y + 8}h80`, 1.6)).join('') +
		water(462)
);

/* ── New York: the Brooklyn Bridge and the city behind it ── */

const block = (x, w, h) =>
	solid(box(x, 400 - h, w, h), 1.4) + windows(x + 7, 400 - h + 10, Math.floor((w - 8) / 10), Math.floor((h - 14) / 14), 10) ;
const pylon = (x) =>
	solid(`M${x - 46} 470L${x - 38} 130h76l8 340z`, 3) +
	line(`M${x - 44} 130h88M${x - 40} 118h80v12M${x - 37} 160h74M${x - 43} 372h86`) +
	line(pointedArch(x - 27, 372, 22, 180) + pointedArch(x + 5, 372, 22, 180), 2.4) +
	many(16, (i) => line(`M${x - 40} ${388 + i * 5}h${i % 2 ? 80 : 74}`, 0.7));
// The height of a main cable at any point between two towers.
const sag = (x) => {
	const t = (x - 220) / 360;
	return Math.round(130 + 4 * 190 * t * (1 - t));
};
save(
	'new-york',
	stars(40, 180) +
		moon(690, 80, 26) +
		seed_rows() +
		line('M0 392q110-176 220-262q180 380 360 0q110 86 220 262', 3) +
		line('M0 404q110-170 220-260q180 384 360 0q110 90 220 260', 1.4) +
		many(33, (i) => line(`M${240 + i * 10} ${sag(240 + i * 10)}V404`, 0.8)) +
		many(14, (i) => line(`M${10 + i * 14} ${380 - i * 15}V404M${790 - i * 14} ${380 - i * 15}V404`, 0.8)) +
		[220, 580].map((x) => many(6, (i) => line(`M${x} 140L${x - 150 + i * 22} 404M${x} 140L${x + 150 - i * 22} 404`, 0.6, PALE, 0.5))).join('') +
		pylon(220) +
		pylon(580) +
		line('M0 404h800M0 416h800', 2.4) +
		many(50, (i) => line(`M${i * 16} 404l8 12l8-12`, 0.8)) +
		water(478)
);
function seed_rows() {
	let shapes = '';
	for (let x = 4; x < 790; ) {
		const w = between(34, 62);
		const h = between(50, 190);
		shapes += block(x, w, h);
		if (random() < 0.4) shapes += line(`M${x + w / 2} ${400 - h}v${-between(12, 40)}`, 1.4);
		x += w + 3;
	}
	return shapes + line('M0 400h800', 1.4);
}

/* ── Tokyo: the tower, the city, the mountain and blossom ── */

// Where the tower's left leg is at a given height.
const leg = (y) => {
	const t = (y - 120) / 360;
	return Math.round(218 - 62 * t * t - 4 * t);
};
const flower = (x, y, r) =>
	many(5, (i) => {
		const a = (i * Math.PI * 2) / 5 + x;
		const p = (angle, far) => `${(x + Math.cos(angle) * far).toFixed(1)} ${(y + Math.sin(angle) * far).toFixed(1)}`;
		return line(`M${x} ${y}Q${p(a - 0.6, r * 1.5)} ${p(a, r)}Q${p(a + 0.6, r * 1.5)} ${x} ${y}`, 1.4, PALE);
	}) + `<circle cx="${x}" cy="${y}" r="2" fill="${GOLD}"/>`;
save(
	'tokyo',
	stars(40, 200) +
		moon(110, 100, 30) +
		line('M230 420Q380 300 452 196q10-10 22-4q12-8 24 0q14-4 24 8Q600 310 790 420', 2.6) +
		line('M410 252l20 18l12-22l18 30l16-24l16 28l18-20l14 22l20-16l18 12', 1.8, PALE) +
		many(14, (i) => line(`M${466 + i * 3} ${198 + i}q${(i - 7) * 14} ${70 + i} ${(i - 7) * 34} ${190 - Math.abs(i - 7) * 8}`, 0.6, GOLD, 0.45)) +
		many(18, (i) => {
			const x = i * 45 + between(-6, 6);
			const h = between(40, 110);
			return solid(box(x, 480 - h, 40, h), 1.4) + line(`M${x - 4} ${480 - h}h48`, 1.4) + windows(x + 8, 490 - h, 3, Math.floor((h - 16) / 14), 12);
		}) +
		// The tower, braced all the way up.
		`<path d="M${leg(120)} 120L${leg(240)} 240L${leg(360)} 360L${leg(480)} 480H${436 - leg(480)}L${436 - leg(360)} 360L${436 - leg(240)} 240L${436 - leg(120)} 120z" fill="${INK}" stroke="${GOLD}" stroke-width="2.6"/>` +
		many(12, (i) => {
			const y = 120 + i * 30;
			return line(`M${leg(y)} ${y}H${436 - leg(y)}L${leg(y + 30)} ${y + 30}M${leg(y)} ${y}L${436 - leg(y + 30)} ${y + 30}`, 1.1);
		}) +
		solid(box(188, 236, 60, 20)) +
		solid(box(202, 140, 32, 12)) +
		line('M218 120V40M212 70h12M214 54h8', 2) +
		line('M0 480h800M0 490h800', 1.6) +
		water(504) +
		line('M806 30Q700 60 640 130Q610 170 560 180M690 76Q690 130 720 170M640 130Q600 120 580 90', 3.4) +
		[[560, 180, 13], [586, 166, 9], [580, 90, 12], [604, 112, 9], [642, 128, 14], [668, 104, 10], [690, 80, 13], [720, 170, 13], [700, 146, 10], [712, 56, 11], [750, 44, 14], [776, 62, 10]].map(([x, y, r]) => flower(x, y, r)).join('') +
		many(14, () => line(`M${between(480, 780)} ${between(200, 420)}q5-6 10 0q-5 6-10 0`, 1.2, PALE, 0.7))
);

/* ── London: the clock tower, Parliament and the river ── */

save(
	'london',
	stars(50, 200) +
		moon(120, 90, 28) +
		// The long front of Parliament, spire by spire.
		solid(box(300, 300, 500, 130), 2) +
		line('M300 312h500M300 366h500M300 372h500') +
		many(50, (i) => line(`M${305 + i * 10} 300v-${i % 5 === 0 ? 26 : 9}`, i % 5 === 0 ? 2 : 1.2)) +
		many(49, (i) => line(pointedArch(307 + i * 10, 362, 6, 40) + pointedArch(307 + i * 10, 422, 6, 40), 0.9, random() < 0.2 ? PALE : GOLD)) +
		[[420, 190], [610, 230], [742, 210]].map(([x, top]) =>
			solid(box(x - 22, top, 44, 300 - top), 2) + solid(`M${x - 22} ${top}l22-50l22 50z`, 2) + line(`M${x} ${top - 50}v-22M${x - 22} ${top}v-18M${x + 22} ${top}v-18M${x - 22} ${top + 40}h44`, 1.4) + line(pointedArch(x - 13, 296, 10, 46) + pointedArch(x + 3, 296, 10, 46), 1.2)
		).join('') +
		// The clock tower.
		solid(box(188, 210, 84, 220), 3) +
		many(5, (i) => line(`M${204 + i * 13} 222v198`, 1)) +
		line('M188 268h84M188 322h84M188 376h84', 2) +
		solid(box(180, 130, 100, 80), 3) +
		line(circle(230, 170, 31), 2.4, PALE) +
		line(circle(230, 170, 25), 0.8, PALE) +
		many(12, (i) => line(`M${(230 + 25 * Math.sin((i * Math.PI) / 6)).toFixed(1)} ${(170 - 25 * Math.cos((i * Math.PI) / 6)).toFixed(1)}L${(230 + 29 * Math.sin((i * Math.PI) / 6)).toFixed(1)} ${(170 - 29 * Math.cos((i * Math.PI) / 6)).toFixed(1)}`, 1.2, PALE)) +
		line('M230 170v-19M230 170l13 8', 2.4, PALE) +
		solid('M188 130v-30h84v30', 2) +
		many(6, (i) => line(pointedArch(195 + i * 12, 128, 8, 22), 1)) +
		solid('M184 100L230 40l46 60z', 2.4) +
		line('M230 40V14M208 70h44M198 84h64M230 40l-22 60M230 40l22 60', 1.4) +
		// The bridge in front.
		solid('M0 430h800v24H0z', 2.4) +
		line('M0 438h800', 1) +
		many(80, (i) => line(`M${5 + i * 10} 438v16`, 0.8)) +
		many(5, (i) => solid(`M${i * 160} 454h160v56h-12q-68-84-136 0h-12z`, 2) + line(`M${20 + i * 160} 510q60-70 120 0`, 1)) +
		many(6, (i) => line(`M${i * 160} 430v-28M${i * 160 - 5} 402h10${circle(i * 160, 394, 5)}`, 1.6)) +
		water(520)
);

/* ── Everest: ridge behind ridge, and a line of prayer flags ── */

// A ridge through the points given, with strokes running down from each.
const ridge = (points, fall) => {
	let d = `M${points[0].join(' ')}`;
	for (let i = 1; i < points.length; i++) {
		const [ax, ay] = points[i - 1];
		const [bx, by] = points[i];
		for (let s = 1; s <= 4; s++) {
			d += `L${Math.round(ax + ((bx - ax) * s) / 4 + (s < 4 ? between(-6, 6) : 0))} ${Math.round(ay + ((by - ay) * s) / 4 + (s < 4 ? between(-9, 9) : 0))}`;
		}
	}
	const hatching = points.slice(1, -1).map(([x, y]) =>
		many(9, (i) => line(`M${x + (i - 4) * 9} ${y + 12 + Math.abs(i - 4) * 9}l${(i - 4) * 5} ${between(fall / 3, fall)}`, 0.8, GOLD, 0.55))
	).join('');
	// Only the skyline is drawn; the sides of the hill are filled but not outlined.
	return `<path d="${d}V600H${points[0][0]}z" fill="${INK}"/>` + line(d) + hatching;
};
save(
	'everest',
	stars(110, 300) +
		moon(670, 96, 28) +
		ridge([[0, 360], [110, 262], [190, 318], [300, 230], [420, 330]], 60) +
		ridge([[180, 420], [330, 240], [384, 200], [470, 76], [540, 190], [590, 172], [680, 300], [800, 380]], 150) +
		line('M470 76L452 140L470 190L446 250L462 320M470 76L490 132L520 170L512 230', 1.6, PALE) +
		line('M436 126l18 18l16-20l14 22l20-14M366 212l20 6l14-14M560 188l14 20l18-12', 1.4, PALE) +
		ridge([[0, 452], [90, 372], [170, 430], [270, 350], [380, 470], [500, 400], [640, 490], [800, 420]], 80) +
		ridge([[0, 540], [200, 486], [360, 552], [560, 500], [800, 556]], 34) +
		line('M40 448Q240 540 470 440', 1.2, PALE) +
		many(17, (i) => {
			const t = (i + 0.5) / 18;
			const x = Math.round((1 - t) * (1 - t) * 40 + 2 * t * (1 - t) * 240 + t * t * 470);
			const y = Math.round((1 - t) * (1 - t) * 448 + 2 * t * (1 - t) * 540 + t * t * 440);
			return solid(`M${x - 7} ${y}l14-1l-1 20l-6-3l-6 4z`, 1.4, i % 2 ? PALE : GOLD);
		})
);

/* ── The rainforest: tall trunks, vines and a river ── */

const leafClump = (x, y, spread, count) =>
	many(count, () => {
		const lx = x + between(-spread, spread);
		const ly = y + between(-spread / 2, spread / 2);
		const dx = between(8, 17) * (random() < 0.5 ? -1 : 1);
		const dy = between(-9, 9);
		return solid(`M${lx} ${ly}q${dx / 2 - dy / 2} ${dy / 2 + dx / 3} ${dx} ${dy}q${-dx / 2 + dy / 2} ${-dy / 2 - dx / 3} ${-dx} ${-dy}z`, 1.1, random() < 0.12 ? PALE : GOLD);
	});
const trunk = (x, foot, w, colour = GOLD, opacity = 1) =>
	`<path d="M${x - w} ${foot}q${w * 0.7}-30 ${w * 0.6}-90L${x - w * 0.3} 0h${w * 0.6}l${w * 0.1} ${foot - 90}q0 60 ${w * 0.6} 90z" fill="${INK}" stroke="${colour}" stroke-width="2" opacity="${opacity}"/>` +
	many(Math.round(w / 3), () => {
		const at = x + between(-w / 4, w / 4);
		const y = between(30, foot - 110);
		return line(`M${at} ${y}q${between(-4, 4)} 30 0 ${between(30, 80)}`, 0.8, colour, opacity * 0.6);
	});
const fern = (x, y, size) =>
	many(7, (i) => {
		const lean = (i - 3) * size * 0.32;
		const up = size - Math.abs(i - 3) * size * 0.12;
		return line(`M${x} ${y}q${lean * 0.4} ${-up} ${lean} ${-up * 0.7}`, 1.6) +
			many(8, (j) => {
				const t = (j + 1) / 10;
				const px = x + 2 * t * (1 - t) * lean * 0.4 + t * t * lean;
				const py = y - 2 * t * (1 - t) * up - t * t * up * 0.7;
				return line(`M${(px - 7).toFixed(1)} ${(py - 1).toFixed(1)}L${px.toFixed(1)} ${py.toFixed(1)}l7-1`, 0.9);
			});
	});
save(
	'rainforest',
	moon(400, 120, 34) +
		[[250, 380, 10], [300, 360, 7], [352, 372, 8], [448, 372, 7], [506, 362, 9], [560, 384, 11]].map(([x, y, w]) => trunk(x, y, w, GOLD, 0.45)).join('') +
		many(9, (i) => leafClump(230 + i * 44, i > 2 && i < 6 ? 250 : 210, 34, 16)) +
		line('M344 386Q420 396 398 430Q340 470 420 500Q500 530 380 600', 2.4, PALE) +
		line('M456 386Q500 404 456 436Q410 466 494 492Q610 530 600 600', 2.4, PALE) +
		many(22, (i) => {
			const y = 400 + i * 9;
			const x = 400 + Math.round(Math.sin(i / 3.2) * 34) + i * 3;
			return line(`M${x - 8 - i} ${y}q${8 + i} -3 ${16 + i * 2} 0`, 1, PALE, 0.55);
		}) +
		line('M0 420Q180 380 344 386M456 386Q620 380 800 420', 1.6) +
		trunk(96, 540, 40) +
		trunk(196, 470, 22) +
		trunk(628, 480, 24) +
		trunk(724, 556, 42) +
		// Hanging vines, with a few leaves along each.
		[[96, 60, 196], [196, 40, 290], [628, 50, 724], [724, 90, 800], [0, 120, 96]].map(([x, y, to]) => {
			const middle = (x + to) / 2;
			return line(`M${x} ${y}Q${middle} ${y + 190} ${to} ${y}`, 1.4) + leafClump(middle, y + 100, 24, 8);
		}).join('') +
		many(9, (i) => leafClump(i * 100, 26, 56, 34)) +
		[[60, 572, 90], [190, 590, 70], [280, 540, 46], [560, 548, 52], [660, 590, 76], [766, 584, 92]].map(([x, y, size]) => fern(x, y, size)).join('')
);

/* ── The Great Barrier Reef: coral and light under water ── */

// A branch that forks, and forks again.
const coral = (x, y, angle, length, depth, colour) => {
	const ex = x + Math.cos(angle) * length;
	const ey = y + Math.sin(angle) * length;
	const here = line(`M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`, 0.8 + depth * 0.9, colour);
	if (!depth) return here + `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2.2" fill="${colour}"/>`;
	return here + [-1, 1].map((side) => coral(ex, ey, angle + side * (0.3 + random() * 0.3), length * (0.68 + random() * 0.16), depth - 1, colour)).join('');
};
// A sea fan: ribs spreading from one foot, joined by arcs.
const fan = (x, y, r) =>
	many(19, (i) => {
		const a = Math.PI * (1.12 + (i / 18) * 0.76);
		return line(`M${x} ${y}q${(Math.cos(a) * r * 0.4 + 8).toFixed(1)} ${(Math.sin(a) * r * 0.5).toFixed(1)} ${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, 1.1);
	}) +
	many(6, (i) => {
		const q = r * (0.4 + i * 0.12);
		const end = (a) => `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`;
		return line(`M${end(Math.PI * 1.14)}A${q} ${q} 0 0 1 ${end(Math.PI * 1.86)}`, 0.8, GOLD, 0.7);
	});
// Brain coral: a dome covered in wandering grooves.
const brain = (x, y, r) =>
	solid(`M${x - r} ${y}a${r} ${r * 0.8} 0 0 1 ${r * 2} 0z`) +
	many(5, (i) => {
		const h = r * 0.8 * (0.18 + i * 0.16);
		const half = r * Math.sqrt(1 - (h / (r * 0.8)) ** 2) - 6;
		let d = `M${(x - half).toFixed(1)} ${(y - h).toFixed(1)}`;
		const steps = Math.floor((half * 2) / 11);
		for (let s = 0; s < steps; s++) d += `q${((half * 2) / steps / 2).toFixed(1)} ${s % 2 ? 9 : -9} ${((half * 2) / steps).toFixed(1)} 0`;
		return line(d, 1.3);
	});
const sponge = (x, y, h, w) => solid(`M${x - w} ${y}q${w * 0.5} ${-h * 0.5} 0 ${-h}h${w * 2}q${-w * 0.5} ${h * 0.5} 0 ${h}z`, 2) + line(`M${x - w} ${y - h}a${w} 5 0 1 0 ${w * 2} 0a${w} 5 0 1 0 ${-w * 2} 0`, 1.6) + many(3, (i) => line(`M${x - w / 2 + (i * w) / 2} ${y - h + 14}v${h - 22}`, 0.8, GOLD, 0.6));
const tiny = (x, y, s) => line(`M${x} ${y}q${s}-${s * 0.8} ${s * 2} 0q-${s} ${s * 0.8}-${s * 2} 0l${-s * 0.6}-${s * 0.5}v${s}z`, 1.1, PALE, 0.85);
save(
	'barrier-reef',
	// The surface, and shafts of light falling from it.
	many(6, (i) => line(`M-20 ${18 + i * 9}${'q22-8 44 0t44 0'.repeat(10)}`, 1.1 - i * 0.12, PALE, 0.7 - i * 0.1)) +
		[90, 230, 380, 470, 620, 720].map((x, i) => `<path d="M${x} 60h${20 + (i % 3) * 14}L${x - 70} 520h-${50 + (i % 2) * 30}z" fill="${PALE}" opacity="0.045"/>`).join('') +
		// A shoal crossing the light.
		many(46, (i) => tiny(250 + (i % 12) * 30 + between(-10, 10) + Math.floor(i / 12) * 14, 150 + Math.floor(i / 12) * 26 + (i % 12) * 7 + between(-7, 7), 6)) +
		many(40, () => line(circle(between(20, 780), between(90, 420), between(1, 4)), 0.8, PALE, 0.5)) +
		line('M0 520q90-70 170-20t180 20t190-30t150 10t110-40', 2) +
		fan(140, 500, 170) +
		fan(664, 500, 140) +
		coral(330, 540, -Math.PI / 2, 66, 5, GOLD) +
		coral(540, 540, -Math.PI / 2 + 0.15, 56, 4, PALE) +
		coral(40, 560, -Math.PI / 2 + 0.3, 44, 4, PALE) +
		coral(770, 556, -Math.PI / 2 - 0.3, 52, 5, GOLD) +
		sponge(236, 556, 120, 13) +
		sponge(266, 560, 84, 11) +
		sponge(208, 562, 66, 10) +
		brain(440, 570, 82) +
		brain(150, 590, 66) +
		brain(652, 586, 74) +
		many(60, () => {
			const x = between(0, 800);
			const h = between(20, 70);
			return line(`M${x} 600q${between(-16, 16)} ${-h / 2} ${between(-8, 8)} ${-h}`, 1.2, GOLD, 0.7);
		})
);
