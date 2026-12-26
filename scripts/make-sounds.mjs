// Makes the three tracks of "Relaxing Sounds to Keep You Awake" for the AudioPlayer demo.
// Every sound is a sum, so nobody else's recording is in here. It needs ffmpeg.
//
//   node scripts/make-sounds.mjs [folder]
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const RATE = 22050; // Samples in a second.
const folder = process.argv[2] ?? 'static/audio';

// Random, but the same every time, so running this again makes the same files.
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = () => random() * 2 - 1;
/** @param {number} pitch @param {number} time */
const wave = (pitch, time) => Math.sin(2 * Math.PI * pitch * time);

/**
 * Adds a sound to a track. `sound` is given the seconds since it began.
 * @param {Float32Array} track @param {number} start @param {number} length @param {(time: number) => number} sound
 */
function add(track, start, length, sound) {
	const from = Math.round(start * RATE);
	for (let i = 0; i < length * RATE && from + i < track.length; i++) track[from + i] += sound(i / RATE);
}

/** A hum that slowly finds "Twinkle, Twinkle, Little Star", then shudders and stops. */
function fridge() {
	const track = new Float32Array(16 * RATE);
	const tune = [0, 0, 7, 7, 9, 9, 7]; // Steps up from the first note.
	let pitch = 196;
	let turns = 0;
	add(track, 0, 14.6, (time) => {
		const note = Math.floor((time - 5) / 1.15);
		const target = 196 * 2 ** ((tune[Math.min(note, 6)] ?? 0) / 12);
		pitch += (target - pitch) * 0.0006; // It slides, as a fridge has no keys.
		turns += pitch / RATE;
		const nearest = Math.min(6, Math.max(0, Math.round((time - 5) / 1.15))) * 1.15 + 5;
		const push = 1 - 0.5 * Math.exp(-(((time - nearest) / 0.07) ** 2)); // A breath between notes.
		const singing = Math.min(1, Math.max(0, (time - 3) / 3));
		const motor = 0.5 * wave(98, time) + 0.35 * wave(196, time) + 0.12 * wave(294, time) + 0.05 * noise();
		const voice = push * (Math.sin(2 * Math.PI * turns) + 0.45 * Math.sin(4 * Math.PI * turns) + 0.2 * Math.sin(6 * Math.PI * turns));
		return motor * (1 - 0.65 * singing) * (1 + 0.1 * wave(3, time)) + voice * singing * 0.7;
	});
	// The shudder.
	for (let i = 0; i < 7; i++) add(track, 14.5 + i * 0.09, 0.08, (time) => (0.9 - i * 0.12) * wave(82, time) * Math.exp(-time * 40));
	return track;
}

/**
 * One drip: a note that slides up quickly, with a fainter one from the far side of the sink.
 * @param {Float32Array} track @param {number} start @param {number} pitch
 */
function drip(track, start, pitch, loud = 1) {
	for (const [wait, level] of [[0, 1], [0.13, 0.3], [0.26, 0.1]]) {
		add(track, start + wait, 0.16, (time) => loud * level * Math.min(1, time * 400) * Math.exp(-time * 32) * wave(pitch * (1 + time * 2.5), time));
	}
}

/** It drips. Then it finds a beat. Then you think it has stopped. */
function tap() {
	const track = new Float32Array(16 * RATE);
	for (const start of [0.4, 2.1, 3.6]) drip(track, start, 700);
	const beat = 0.25;
	const bars = ['700 . . . 700 . . .', '700 . 1050 . 700 . 1050 .', '700 . 1050 880 700 . 1050 1320', '700 525 1050 880 700 1320 1050 880'];
	[...bars, bars[3]].forEach((bar, b) => bar.split(' ').forEach((pitch, i) => pitch !== '.' && drip(track, 4.8 + (b * 8 + i) * beat * 0.8, +pitch, i % 4 ? 0.6 : 1)));
	drip(track, 14.9, 700);
	return track;
}

/**
 * A rustle is lots of tiny snaps. `loud` says how brave they're being.
 * @param {Float32Array} track @param {number} start @param {number} length @param {number} snaps @param {number} loud
 */
function rustle(track, start, length, snaps, loud) {
	for (let i = 0; i < length * snaps; i++) {
		const when = random() * length;
		const level = loud * Math.sin((Math.PI * when) / length) * (0.2 + random() ** 3);
		const pitch = 2200 + random() * 4500;
		const fade = 250 + random() * 500;
		add(track, start + when, 0.02, (time) => level * Math.exp(-time * fade) * (0.6 * noise() + 0.6 * wave(pitch, time)));
	}
}

/** Slowly, so nobody hears. Everybody hears. */
function crisps() {
	const track = new Float32Array(15 * RATE);
	rustle(track, 0.4, 0.7, 70, 0.5);
	rustle(track, 2, 1.6, 45, 0.45);
	rustle(track, 4.6, 0.35, 260, 0.9); // The bag gives way.
	rustle(track, 6.6, 0.8, 60, 0.4);
	for (const start of [8.2, 8.62, 9.02, 9.4]) rustle(track, start, 0.17, 320, 0.8); // Crunch, crunch.
	let last = 0;
	add(track, 10.8, 1.1, (time) => {
		const hiss = noise();
		const sh = hiss - last; // Takes the rumble out, which leaves "shhh".
		last = hiss;
		return 0.13 * sh * Math.sin((Math.PI * time) / 1.1);
	});
	rustle(track, 12.9, 1.5, 30, 0.35); // Even more slowly.
	return track;
}

for (const [name, track] of Object.entries({ fridge: fridge(), tap: tap(), crisps: crisps() })) {
	// A soft start and end, so nobody jumps.
	for (let i = 0; i < RATE * 0.3; i++) {
		track[i] *= i / (RATE * 0.3);
		track[track.length - 1 - i] *= i / (RATE * 0.3);
	}
	const raw = `${folder}/${name}.raw`;
	writeFileSync(raw, track);
	// loudnorm brings all three to the same gentle level, and alimiter rounds off anything sharp.
	execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', raw, '-af', 'loudnorm=I=-23:TP=-3:LRA=11,alimiter=limit=0.3:level=false', '-ar', RATE, '-b:a', '40k', '-map_metadata', '-1', `${folder}/${name}.mp3`].map(String));
	rmSync(raw);
}
