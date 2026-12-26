<!--
  ExpandableSankey — shows where something went, such as money or time. Press a box to see inside it.

  It's really a nested list. When there's room, CSS lifts the same rows into a diagram, with a band
  for everything that goes from one box to another. On a phone it stays a list.

  You only give it the smallest amounts. It adds up the rest, so the totals always agree.

  Nothing to install: this one file is all you need.
-->
<script lang="ts" module>
	export interface SankeyNode {
		id: string;
		label: string;
		/** The id of the box this one is inside. */
		parent?: string;
		/** Start with this box open. */
		expanded?: boolean;
		/** Any CSS colour. Leave it out to match the box it's inside, or to have one chosen. */
		color?: string;
	}

	export interface SankeyLink {
		source: string;
		target: string;
		value: number;
	}

	export interface ExpandableSankeyProps {
		/** The boxes. They're drawn in this order, from the top. */
		nodes: SankeyNode[];
		/** How much goes from one box to another. */
		links: SankeyLink[];
		/** What it's about. Screen readers say it. */
		label: string;
		/** Turns a number into words, such as £20 or 2h 40m. */
		format?: (value: number) => string;
		/** Roughly how tall the diagram is, in pixels. It grows as people open boxes. */
		height?: number;
	}
</script>

<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';

	let { nodes, links, label, format = (value) => value.toLocaleString('en-GB'), height = 400 }: ExpandableSankeyProps = $props();

	const ROW = 44; // The least room a box gets, so that its name always fits.
	const GAP = 10; // Between one box and the next.
	const COLOURS = ['#4f6bed', '#0f8a7e', '#d6409f', '#c26a0c', '#7c5cdb', '#3f8f3f', '#c8453b', '#64748b'];

	const byId = $derived.by(() => {
		const all = new Map(nodes.map((node) => [node.id, { ...node }]));
		// If two boxes are each inside the other, take one of them out.
		for (const node of all.values()) {
			let outer: SankeyNode | undefined = node;
			for (let i = 0; i < nodes.length && outer; i++) {
				outer = all.get(outer.parent ?? '');
				if (outer === node) node.parent = undefined;
			}
		}
		return all;
	});
	const hasInside = (id: string) => [...byId.values()].some((node) => node.parent === id);

	/** A box's id, after the ids of every box it's inside. The outside one comes first. */
	function path(id: string): string[] {
		const parent = byId.get(id)?.parent;
		return parent && byId.has(parent) ? [...path(parent), id] : [id];
	}

	function colour(id: string) {
		const from = path(id).reverse().find((outer) => byId.get(outer)?.color) ?? path(id)[0];
		const outside = [...byId.values()].filter((node) => path(node.id).length === 1);
		return byId.get(from)?.color ?? COLOURS[outside.findIndex((node) => node.id === from) % COLOURS.length];
	}

	// ---- Opening and closing ----

	const pressed = new SvelteSet<string>(); // Boxes that aren't the way your data started them.

	function toggle(id: string) {
		if (!pressed.delete(id)) pressed.add(id);
	}
	function isOpen(id: string) {
		return !!byId.get(id)?.expanded !== pressed.has(id);
	}
	/** The box people can see: this one, or the closed box that's hiding it. */
	function shown(id: string) {
		return path(id).find((outer) => !isOpen(outer)) ?? id;
	}

	// ---- Adding up what goes where ----

	const sum = (some: SankeyLink[]) => some.reduce((total, link) => total + link.value, 0);

	/** Everything that goes in or out of a box, or of anything inside it. It's the same whether it's open or closed. */
	function total(id: string) {
		const crossing = links.filter((link) => byId.has(link.source) && byId.has(link.target) && path(link.source).includes(id) !== path(link.target).includes(id));
		const into = crossing.filter((link) => path(link.target).includes(id));
		return Math.max(sum(into), sum(crossing) - sum(into));
	}

	/** A box and those it's inside, leaving out any that the other one is inside too. */
	const apart = (id: string, other: string) => path(id).filter((outer) => !path(other).includes(outer));

	const flows = $derived.by(() => {
		const totals: Record<string, SankeyLink> = {};
		for (const { source, target, value } of links) {
			if (!byId.has(source) || !byId.has(target)) continue;
			// To get inside an open box, it goes through that box first. If nothing leads to its start, it comes from the box round it.
			const from = links.some((link) => link.target === source) ? [] : apart(source, target);
			const stops = [...from, source, ...apart(target, source)].map(shown).filter((id, i, all) => id !== all[i - 1]);
			for (let i = 1; i < stops.length; i++) {
				const flow = (totals[`${stops[i - 1]} ${stops[i]}`] ??= { source: stops[i - 1], target: stops[i], value: 0 });
				flow.value += value;
			}
		}
		// Leave out any flow that goes back to where it came from, or the columns would never end.
		const onward: SankeyLink[] = [];
		const back: SankeyLink[] = [];
		for (const flow of Object.values(totals)) {
			const reached = [flow.target];
			for (const id of reached) {
				reached.push(...onward.filter((next) => next.source === id && !reached.includes(next.target)).map((next) => next.target));
			}
			(reached.includes(flow.source) ? back : onward).push(flow);
		}
		return { onward, back };
	});

	// An amount for a box, as well as for something inside it, is probably one amount given twice.
	$effect(() => {
		if (!import.meta.env.DEV) return;
		for (const { source, target } of flows.back) {
			console.warn(`ExpandableSankey: "${source}" to "${target}" goes back to where it came from, so it isn't drawn. A Sankey only goes one way.`);
		}
		for (const { source, target } of links) {
			const inside = links.find(
				(link) => (link.source !== source || link.target !== target) && path(link.source).includes(source) && path(link.target).includes(target)
			);
			if (inside) {
				console.warn(`ExpandableSankey: "${source}" to "${target}" may be counted twice, as there's also "${inside.source}" to "${inside.target}". Only give the smallest amounts.`);
			}
		}
	});

	// ---- Where it all goes in the diagram ----

	const diagram = $derived.by(() => {
		// y1 and y2 are how far down each band starts and ends.
		const bands = flows.onward.map((flow) => ({ ...flow, y1: 0, y2: 0 }));
		const boxes = [...byId.values()]
			.filter((node) => shown(node.id) === node.id)
			.map((node) => {
				const into = bands.filter((band) => band.target === node.id);
				const out = bands.filter((band) => band.source === node.id);
				return { ...node, into, out, total: total(node.id), column: 0, size: 0, room: 0, middle: 0 };
			});
		const find = (id: string) => boxes.find((box) => box.id === id)!;

		// Each box goes one column after the last thing that leads to it, and the ends line up on the right.
		for (let i = 1; i < boxes.length; i++) {
			for (const { source, target } of flows.onward) {
				find(target).column = Math.max(find(target).column, find(source).column + 1);
			}
		}
		const last = Math.max(1, ...boxes.map((box) => box.column));
		for (const box of boxes) if (box.into.length && !box.out.length) box.column = last;
		const columns = Array.from({ length: last + 1 }, (_, column) => boxes.filter((box) => box.column === column));

		const biggest = Math.max(1, ...columns.map((column) => column.reduce((total, box) => total + box.total, 0)));
		const scale = height / biggest; // How many pixels tall a 1 is.
		for (const box of boxes) {
			box.size = box.total * scale;
			box.room = Math.max(ROW, box.size) + GAP;
		}
		const needs = (some: typeof boxes) => some.reduce((total, box) => total + box.room, 0);
		const tall = Math.max(...columns.map(needs));

		// Put each box level with whatever leads to it, as long as there's still room for the ones below.
		for (const column of columns) {
			let top = 0;
			column.forEach((box, i) => {
				const level = box.into.reduce((total, flow) => total + find(flow.source).middle * flow.value, 0) / sum(box.into);
				const lowest = tall - needs(column.slice(i));
				top = Math.max(top, Math.min(lowest, (level || tall / 2) - box.room / 2));
				box.middle = top + box.room / 2;
				top += box.room;
			});
		}

		// Stack the bands down each side of a box, in the same order as the boxes at their other ends.
		for (const box of boxes) {
			let y = box.middle - box.size / 2;
			for (const band of box.out.sort((a, b) => find(a.target).middle - find(b.target).middle)) {
				band.y1 = y;
				y += band.value * scale;
			}
			y = box.middle - box.size / 2;
			for (const band of box.into.sort((a, b) => find(a.source).middle - find(b.source).middle)) {
				band.y2 = y;
				y += band.value * scale;
			}
		}
		const shapes = bands.map(({ source, target, value, y1, y2 }) => {
			const [from, to] = [find(source), find(target)];
			const [x1, x2] = [(from.column / last) * 100, (to.column / last) * 100];
			const half = (x1 + x2) / 2;
			const thick = value * scale;
			return {
				id: `${source} ${target}`,
				colour: colour(to.out.length ? target : source),
				words: `${from.label} to ${to.label}: ${format(value)}`,
				d: `M${x1} ${y1}C${half} ${y1} ${half} ${y2} ${x2} ${y2}L${x2} ${y2 + thick}C${half} ${y2 + thick} ${half} ${y1 + thick} ${x1} ${y1 + thick}Z`
			};
		});
		return { boxes, shapes, last, tall, biggest };
	});
</script>

<div class="sankey" role="group" aria-label={label}>
	<div class="plot" style:--tall="{diagram.tall}px" style:--columns={diagram.last}>
		<svg viewBox="0 0 100 {diagram.tall}" preserveAspectRatio="none" aria-hidden="true">
			{#each diagram.shapes as shape (shape.id)}
				<path d={shape.d} fill={shape.colour}><title>{shape.words}</title></path>
			{/each}
		</svg>
		{@render rows(undefined)}
	</div>
</div>

<!-- Every box inside this one. A list can hold more lists, so this uses itself. -->
{#snippet rows(parent: string | undefined)}
	<ul role="list" aria-label={parent && `Inside ${byId.get(parent)?.label}`}>
		{#each diagram.boxes.filter((box) => (byId.has(box.parent ?? '') ? box.parent : undefined) === parent) as box (box.id)}
			<li>
				<div
					class={['box', { end: !box.out.length }]}
					style:--colour={colour(box.id)}
					style:--x="{(box.column / diagram.last) * 100}%"
					style:--y="{box.middle}px"
					style:--size="{box.size}px"
					style:--share="{(box.total / diagram.biggest) * 100}%"
				>
					{#if hasInside(box.id)}
						<button type="button" class="name" aria-expanded={isOpen(box.id)} onclick={() => toggle(box.id)}>
							<span class="side"><span class="words"><span class="label">{box.label}</span> <span class="total">{format(box.total)}</span></span></span>
						</button>
					{:else}
						<div class="name"><span class="side"><span class="words"><span class="label">{box.label}</span> <span class="total">{format(box.total)}</span></span></span></div>
					{/if}
					{#if box.out.length}
						<div class="bar" aria-hidden="true">
							{#each box.out as flow (flow.target)}
								<span style:flex={flow.value} style:background={colour(flow.target)}></span>
							{/each}
						</div>
						<ul class="next" role="list" aria-label="Where it went">
							{#each box.out as flow (flow.target)}
								<li style:--colour={colour(flow.target)}>{byId.get(flow.target)?.label} {format(flow.value)}</li>
							{/each}
						</ul>
					{/if}
				</div>
				{#if isOpen(box.id) && hasInside(box.id)}
					{@render rows(box.id)}
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<style>
	.sankey {
		color-scheme: light dark;
		--paper: light-dark(white, #1f2937);
		container-type: inline-size;
		width: 100%;
		color: light-dark(#1f2937, #f9fafb);
	}
	:global([data-theme='light']) .sankey {
		color-scheme: light;
	}
	:global([data-theme='dark']) .sankey {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .sankey {
		color-scheme: light;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* ---- A list, for a phone ---- */

	svg {
		display: none;
	}
	li ul:not(.next) {
		margin-left: 0.5rem;
		padding-left: 0.875rem;
		border-left: 2px solid color-mix(in srgb, currentColor 20%, transparent);
	}
	.box {
		padding: 0.5rem 0;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
	}
	button.name {
		min-height: 44px; /* Big enough for a thumb. */
		margin: -0.375rem 0;
		cursor: pointer;
	}
	.side,
	.words {
		display: contents;
	}
	.label {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	/* The arrow, after the name in the list, and after the total in the diagram. It points down when the box is open. */
	button .label::after,
	button .total::after {
		content: '';
		display: inline-block;
		width: 0.4em;
		height: 0.4em;
		margin: 0 0.25em 0.1em 0.6em;
		border: solid currentColor;
		border-width: 0 2px 2px 0;
		rotate: -45deg;
	}
	button[aria-expanded='true'] :is(.label, .total)::after {
		rotate: 45deg;
	}
	button .total::after {
		display: none;
	}
	.total {
		margin-left: auto;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.bar {
		display: flex;
		gap: 2px;
		width: max(0.5rem, var(--share));
		height: 0.5rem;
		margin: 0.25rem 0;
		overflow: hidden;
		border-radius: 0.25rem;
	}
	.next {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.875rem;
		font-size: 0.875rem;
	}
	.name::before,
	.next li::before {
		content: '';
		display: inline-block;
		flex: none;
		width: 0.625em;
		height: 0.625em;
		border-radius: 0.2em;
		background: var(--colour);
	}
	.next li::before {
		margin-right: 0.375em;
	}
	button:focus-visible {
		outline: 3px solid var(--colour);
		outline-offset: 2px;
		border-radius: 0.25rem;
	}

	/* ---- A diagram, when there's room: the same rows, each put in its place ---- */

	@container (min-width: 32rem) {
		.plot {
			--end: clamp(7rem, 21cqi, 9rem); /* Room for the names at the end. */
			position: relative;
			height: var(--tall);
			margin-right: var(--end);
		}
		svg {
			position: absolute;
			display: block;
			width: 100%;
			height: var(--tall);
			overflow: visible;
		}
		path {
			opacity: 0.35;
		}
		li ul:not(.next) {
			margin: 0;
			padding: 0;
			border: 0;
		}
		.box {
			position: absolute;
			top: var(--y);
			left: var(--x);
			width: max-content;
			max-width: calc((100cqi - var(--end)) / var(--columns) - 0.25rem);
			padding: 0;
			translate: 0 -50%;
		}
		.end {
			max-width: var(--end);
		}
		.name {
			width: auto;
			min-height: max(44px, var(--size));
			gap: 0.375rem;
			margin: 0;
			font-size: 0.875rem;
			line-height: 1.25;
		}
		.name::before {
			width: 0.75rem;
			height: max(2px, var(--size));
			border-radius: 2px;
		}
		.side {
			display: block;
		}
		button .total::after {
			display: inline-block;
		}
		/* A pale background, so that the bands don't get in the way of the words. */
		.words {
			display: inline;
			padding: 0 0.25rem;
			border-radius: 0.25rem;
			background: color-mix(in srgb, var(--paper) 75%, transparent);
			box-decoration-break: clone;
			-webkit-box-decoration-break: clone;
		}
		button .label::after,
		.bar {
			display: none;
		}
		/* The bands show this, so only screen readers need the words. */
		.next {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}

	@media (hover: hover) {
		path:hover {
			opacity: 0.7;
		}
		button:hover .label {
			text-decoration: underline;
		}
	}

	/* Everything slides to its new place, in browsers that can slide a band. */
	@supports (d: path('M0 0')) {
		@media (prefers-reduced-motion: no-preference) {
			button :is(.label, .total)::after {
				transition: rotate 0.2s;
			}
			path {
				transition:
					d 0.4s,
					opacity 0.4s;
			}
			.box,
			.name,
			.name::before {
				transition:
					top 0.4s,
					left 0.4s,
					height 0.4s,
					min-height 0.4s;
			}
			@starting-style {
				path {
					opacity: 0;
				}
			}
		}
	}
</style>
