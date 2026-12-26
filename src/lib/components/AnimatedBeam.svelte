<!--
  AnimatedBeam — things joined by lines, with a pulse of light running along each
  one. When the light lands, whatever it reaches gives a little jump.

  With less motion, the lines are lit from end to end, and nothing moves. It
  works without JavaScript.

  To change the light's colour, set --beam-color, or give a link its own color.

  No dependencies beyond Svelte 5.
  Start with:
    <AnimatedBeam
      nodes={[{ id: 'a', x: 20, y: 20, icon: 'A' }, { id: 'b', x: 80, y: 20, icon: 'B' }]}
      links={[{ from: 'a', to: 'b' }]}
    />
-->
<script lang="ts" module>
	export interface BeamNode {
		id: string;
		/** Where its middle goes: 0 is the left edge, and 100 is the right. */
		x: number;
		/** 0 is the top, and `height` is the bottom. */
		y: number;
		/** A letter or two, for a circle with no picture. */
		icon?: string;
		/** A picture to fill the circle. A square one works best. */
		image?: string;
		label?: string;
	}

	export interface BeamLink {
		from: string;
		to: string;
		color?: string;
	}

	export interface AnimatedBeamProps {
		nodes: BeamNode[];
		/** For light that goes both ways, add a second link the other way round. */
		links: BeamLink[];
		/** How tall the picture is. It's always 100 wide, so 50 is half as tall as it is wide. */
		height?: number;
		/** How long the light takes to get there. */
		seconds?: number;
		/** Holds the light where it is. */
		paused?: boolean;
	}
</script>

<script lang="ts">
	let { nodes, links, height = 40, seconds = 2, paused = false }: AnimatedBeamProps = $props();

	/** The links whose two ends both exist, with the line to draw for each. */
	const beams = $derived(
		links.flatMap((link) => {
			const a = nodes.find((node) => node.id === link.from);
			const b = nodes.find((node) => node.id === link.to);
			return a && b ? [{ ...link, line: draw(a, b), name: b.label ?? b.icon ?? b.id }] : [];
		})
	);

	/** The names of the nodes this one sends light to, for people who can't see the beams. */
	function goesTo(id: string) {
		return beams.filter((beam) => beam.from === id).map((beam) => beam.name);
	}

	function draw(a: BeamNode, b: BeamNode) {
		const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
		const wide = b.x - a.x;
		const tall = b.y - a.y;
		// With light going both ways, each line bows out to its own side.
		if (links.some((link) => link.from === b.id && link.to === a.id))
			return `M${a.x} ${a.y} Q${middle.x + tall / 3} ${middle.y - wide / 3} ${b.x} ${b.y}`;
		// Otherwise it's a gentle S, along whichever way is longer.
		return Math.abs(wide) > Math.abs(tall)
			? `M${a.x} ${a.y} C${middle.x} ${a.y} ${middle.x} ${b.y} ${b.x} ${b.y}`
			: `M${a.x} ${a.y} C${a.x} ${middle.y} ${b.x} ${middle.y} ${b.x} ${b.y}`;
	}
</script>

<div class={['animated-beam', { paused }]} style:aspect-ratio="100 / {height}" style:--seconds="{seconds}s">
	<svg viewBox="0 0 100 {height}" aria-hidden="true">
		{#each beams as beam, i (i)}
			<g style:--beam-color={beam.color}>
				<path class="track" d={beam.line} />
				<!-- Each light is a thin tail, a thicker one, a soft glow and a bright spark. pathLength makes every line count as 100 long, so the same dashes fit them all. -->
				{#each ['tail', 'flame', 'glow wide', 'glow middle', 'glow', 'spark'] as part (part)}
					<path class="light {part}" d={beam.line} pathLength="100" />
				{/each}
			</g>
		{/each}
	</svg>

	<ul role="list">
		{#each nodes as node (node.id)}
			<li style:left="{node.x}%" style:top="{(node.y / height) * 100}%">
				<span class={['icon', { lands: beams.some((beam) => beam.to === node.id) }]} aria-hidden={node.label ? 'true' : undefined}>
					{#if node.image}<img src={node.image} alt="" />{:else}{node.icon}{/if}
				</span>
				{#if node.label}<span class="label">{node.label}</span>{/if}
				{#if goesTo(node.id).length}<span class="spoken">goes to {goesTo(node.id).join(' and ')}</span>{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.animated-beam {
		color-scheme: light dark;
		position: relative;
		container-type: inline-size; /* So 1cqi is a hundredth of the picture's width. */
		width: 100%; /* Without this, it has no width at all in a flex row. */
		color: light-dark(#1f2937, #f3f4f6);
	}

	:global([data-theme='light']) .animated-beam {
		color-scheme: light;
	}
	:global([data-theme='dark']) .animated-beam {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .animated-beam {
		color-scheme: light;
	}

	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	path {
		fill: none;
		stroke-width: 0.5;
	}

	.track {
		stroke: currentColor;
		opacity: 0.2;
	}

	/* One dash, and then a gap that's longer than the line. Moving the dash moves the light. */
	.light {
		--color: var(--beam-color, light-dark(#2563eb, #7dd3fc));
		stroke: var(--color);
		stroke-linecap: round;
		stroke-dasharray: var(--length) 300px;
		stroke-dashoffset: var(--length); /* Just before the start of the line. */
	}

	.tail {
		--length: 45px;
		stroke-width: 0.5;
		opacity: 0.6;
	}

	.flame {
		--length: 16px;
		stroke-width: 1;
		opacity: 0.8;
	}

	/* A dash with almost no length and round ends is a circle. Three of them, each wider and fainter, look soft. */
	.glow {
		--length: 0.1px;
		stroke-width: 2.8;
		opacity: 0.35;
	}
	.middle {
		stroke-width: 4.2;
		opacity: 0.2;
	}
	.wide {
		stroke-width: 6;
		opacity: 0.12;
	}

	.spark {
		--length: 0.1px;
		stroke: light-dark(var(--color), color-mix(in srgb, var(--color), white 60%)); /* Nearly white in the dark. */
		stroke-width: 1.8;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Its middle is on the line's end, and the label hangs below. */
	li {
		position: absolute;
		width: 12cqi;
		height: 12cqi;
		transform: translate(-50%, -50%);
	}

	.icon {
		display: grid;
		place-items: center;
		height: 100%;
		border: 1px solid light-dark(#d1d5db, #52525b);
		border-radius: 50%;
		background: light-dark(white, #27272a);
		font-size: 6cqi;
		line-height: 1;
		overflow: hidden;
	}

	img {
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
	}

	.label {
		position: absolute;
		top: 100%;
		left: 50%;
		width: max-content;
		max-width: 24cqi;
		padding-top: 0.6em; /* Room for the circle to jump. */
		font-size: max(11px, min(2.4cqi, 1rem)); /* It shrinks with the picture, but never too small to read. */
		line-height: 1.2;
		text-align: center;
		transform: translateX(-50%);
	}

	/* Only for screen readers. */
	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Every light sets off at the same moment, so each one lands just as the next one leaves. */
	@media (prefers-reduced-motion: no-preference) {
		.light {
			animation: travel var(--seconds) linear infinite;
		}
		.lands {
			animation: land var(--seconds) ease-out infinite;
		}
		.paused :is(.light, .lands) {
			animation-play-state: paused;
		}
	}

	@keyframes travel {
		to {
			stroke-dashoffset: calc(var(--length) - 145px); /* The front of every dash goes the same distance, so they stay together. */
		}
	}

	@keyframes land {
		0%,
		30% {
			scale: 1;
		}
		8% {
			scale: 1.15;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.light {
			stroke-dasharray: none;
		}
		.glow,
		.spark {
			display: none;
		}
	}
</style>
