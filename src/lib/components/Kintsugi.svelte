<!--
  Kintsugi — each picture arrives in pieces. The pieces come together as you scroll,
  there's a moment's pause, and then gold runs along the cracks. It's named after the
  way Japanese potters mend broken bowls. The word means joining with gold.

  Scrolling back breaks it again. CSS does all the moving. In browsers without scroll
  animations, or with less motion, every picture is already mended.

  No dependencies beyond Svelte 5.
  Start with:
    <Kintsugi pictures={[{ src: '/bowl.jpg', alt: 'A blue bowl', title: 'The bowl' }]} />
-->
<script lang="ts" module>
	export interface KintsugiPicture {
		src: string;
		/** What it shows, for people who can't see it. */
		alt: string;
		/** The big words underneath. */
		title?: string;
		/** A smaller line under those. */
		text?: string;
	}
</script>

<script lang="ts">
	let { pictures }: { pictures: KintsugiPicture[] } = $props();

	// How far across the picture each dot is, and how far down, in percent. Small letters are where cracks meet each
	// other, or the edge. Capitals are bends on the way, as nothing breaks in a straight line.
	const points: Record<string, [number, number]> = {
		a: [0, 0], b: [38, 0], c: [72, 0], d: [100, 0],
		e: [100, 34], f: [100, 71], g: [100, 100],
		h: [64, 100], i: [27, 100], j: [0, 100],
		k: [0, 62], l: [0, 27],
		m: [46, 41], n: [63, 29], o: [58, 62], p: [35, 58], q: [24, 36],
		A: [13, 29], B: [36, 35], C: [53, 38], D: [82, 27], E: [17, 64], F: [47, 56], G: [79, 71],
		H: [33, 46], I: [27, 78], J: [55, 50], K: [66, 82], L: [47, 18], M: [71, 16]
	};
	// Join the dots, and you get nine pieces. Neighbours share their dots, so they fit together exactly.
	const pieces = ['abLnCmBqAl', 'bcMnL', 'cdeDnM', 'efGoJmCnD', 'fghKoG', 'hiIpFoK', 'ijkEpI', 'klAqHpE', 'qBmJoFpH'];
	// The gold follows the same dots: two long cracks from side to side, and then the ones that branch off.
	const cracks = ['lAqBmCnDe', 'kEpFoGf', 'qHpIi', 'mJoKh', 'nLb', 'nMc'];

	/** Where a dot is in picture number i. Turning the cracks round gives four different breaks. */
	function place(dot: string, i: number) {
		const [across, down] = points[dot];
		return [i % 2 ? 100 - across : across, i % 4 > 1 ? 100 - down : down];
	}

	/** Cuts one piece out of the picture, and says where its middle is, as it spins round that and falls from there. */
	function cut(piece: string, i: number) {
		const dots = [...piece].map((dot) => place(dot, i));
		const middle = [0, 1].map((side) => dots.reduce((sum, dot) => sum + dot[side], 0) / dots.length);
		return `clip-path: polygon(${dots.map(([x, y]) => `${x}% ${y}%`).join(', ')}); --x: ${middle[0]}; --y: ${middle[1]}`;
	}

	/** The line for one crack. The drawing is 150 wide and 100 high, like the picture. */
	function draw(crack: string, i: number) {
		return `M${[...crack].map((dot) => place(dot, i)).map(([x, y]) => `${x * 1.5} ${y}`).join('L')}`;
	}
</script>

<div class="tfe-kintsugi">
	{#each pictures as { src, alt, title, text }, i (i)}
		<figure>
			<div class="tfe-kintsugi-picture">
				<!-- The same picture nine times, each cut to a different shape. It's only downloaded once, and only described once. -->
				{#each pieces as piece, number (piece)}
					<img {src} alt={number ? '' : alt} style={cut(piece, i)} />
				{/each}
				<svg viewBox="0 0 150 100" aria-hidden="true">
					{#each cracks as crack (crack)}
						<path d={draw(crack, i)} pathLength="1" />
					{/each}
				</svg>
			</div>
			{#if title || text}
				<figcaption>
					{#if title}<strong>{title}</strong>{/if}
					{#if text}<span>{text}</span>{/if}
				</figcaption>
			{/if}
		</figure>
	{/each}
</div>

<style>
	.tfe-kintsugi {
		display: grid;
		gap: clamp(5rem, 18vh, 10rem);
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 2rem 0;
		overflow-x: clip; /* Pieces can fly out sideways, but the page mustn't grow. */
	}

	figure {
		width: 100%;
		max-width: 44rem;
		margin: 0 auto;
	}

	.tfe-kintsugi-picture {
		position: relative;
		aspect-ratio: 3 / 2;
	}

	img,
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	img {
		max-width: none;
		object-fit: cover;
	}

	svg {
		overflow: hidden;
		filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.7)); /* A thin dark edge, so the gold shows on a bright picture. */
	}

	path {
		fill: none;
		stroke: var(--tfe-kintsugi-gold, #d9b45b);
		stroke-width: 1.3;
		stroke-linejoin: round;
	}
	path:nth-child(n + 3) {
		stroke-width: 0.9;
	}

	figcaption {
		display: grid;
		gap: 0.35rem;
		margin-top: 1.25rem;
		text-align: center;
	}

	strong {
		font: 400 clamp(1.5rem, 4vw, 2.25rem) / 1.15 Georgia, 'Times New Roman', serif;
		text-wrap: balance;
	}

	@supports (animation-timeline: view()) {
		@media screen and (prefers-reduced-motion: no-preference) {
			/* Each picture keeps track of how far it's got up the page: 0% is just arriving, and 100% is just gone. */
			.tfe-kintsugi-picture {
				view-timeline: --tfe-kintsugi block;
			}

			/* The first animation follows the picture. The second finishes the job at the very bottom of the page,
			   where nobody can scroll any further. On a page too short to scroll, neither runs, and it's mended. */
			img,
			path {
				animation:
					tfe-kintsugi-apart linear both,
					tfe-kintsugi-done linear forwards;
				animation-timeline: --tfe-kintsugi, scroll();
				animation-range:
					entry 25% cover 36%,
					calc(100% - 12rem) 100%;
			}

			img {
				--turn: 9deg;
				transform-origin: calc(var(--x) * 1%) calc(var(--y) * 1%);
			}
			img:nth-child(even) {
				--turn: -11deg;
			}

			/* The gold waits a moment, runs along the two long cracks, and then into the others. */
			path {
				stroke-dasharray: 1 2;
				animation-name: tfe-kintsugi-dry, tfe-kintsugi-done;
				animation-range:
					cover 40% cover 48%,
					calc(100% - 12rem) 100%;
			}
			path:nth-child(n + 3) {
				animation-range:
					cover 44% cover 51%,
					calc(100% - 12rem) 100%;
			}
		}
	}

	/* They lie in a heap on the picture's bottom edge, as if they'd been dropped: the higher a piece belongs, the further
	   it has fallen. So nothing covers the words above the picture, or the ones below. */
	@keyframes tfe-kintsugi-apart {
		from {
			transform: translate(calc((var(--x) - 50) * 0.3%), calc((72 - var(--y)) * 0.6%)) rotate(var(--turn));
		}
	}
	@keyframes tfe-kintsugi-dry {
		from {
			stroke-dashoffset: 1;
		}
	}
	@keyframes tfe-kintsugi-done {
		to {
			transform: none;
			stroke-dashoffset: 0;
		}
	}
</style>
