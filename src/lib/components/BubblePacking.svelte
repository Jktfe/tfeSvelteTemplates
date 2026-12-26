<!-- BubblePacking compares values by area. Start with <BubblePacking {data} />. Only Svelte 5 is needed. -->
<script module lang="ts">
	export interface BubbleItem {
		id: string;
		label: string;
		value: number;
		color?: string;
		group?: string;
	}

	export interface BubblePackingProps {
		data: BubbleItem[];
		width?: number;
		height?: number;
		colorScheme?: string[];
		showLabels?: boolean;
		onBubbleClick?: (item: BubbleItem) => void;
		onBubbleHover?: (item: BubbleItem | null) => void;
		tooltipFormatter?: (item: BubbleItem) => string;
		class?: string;
	}

	const palette = [
		'#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f',
		'#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab'
	];

	interface Circle {
		item: BubbleItem;
		x: number;
		y: number;
		r: number;
	}

	// Biggest first. Try 32 directions and keep the closest spot that clears every earlier bubble.
	function pack(items: BubbleItem[], width: number, height: number) {
		const sorted = items.filter(item => Number.isFinite(item.value) && item.value > 0)
			.sort((a, b) => b.value - a.value);
		if (!sorted.length || width <= 4 || height <= 4) return [];

		const placed: Circle[] = [];
		const gap = Math.sqrt(sorted[0].value) * 0.05;
		let left = 0, top = 0, right = 0, bottom = 0;

		for (const item of sorted) {
			// Taking the square root makes area proportional to value.
			const r = Math.sqrt(item.value);
			let x = 0, y = 0, best = Infinity;

			for (let step = 0; step < 32; step++) {
				const angle = step * Math.PI / 16;
				const dx = Math.cos(angle), dy = Math.sin(angle);
				let distance = 0;

				for (const other of placed) {
					// Measure the other centre along our line and sideways from it.
					const along = other.x * dx + other.y * dy;
					const across = other.x * dy - other.y * dx;
					const clearance = r + other.r + gap;
					if (Math.abs(across) >= clearance) continue;
					// Pythagoras gives the far edge of the space we need to leave clear.
					const edge = along + Math.sqrt(clearance ** 2 - across ** 2);
					distance = Math.max(distance, edge);
				}

				// A wide chart has more room for a horizontal move. A tall chart favours vertical moves.
				const score = distance * Math.hypot(dx / width, dy / height);
				if (score < best) {
					best = score;
					x = distance * dx;
					y = distance * dy;
				}
			}

			placed.push({ item, x, y, r });
			left = Math.min(left, x - r);
			right = Math.max(right, x + r);
			top = Math.min(top, y - r);
			bottom = Math.max(bottom, y + r);
		}

		// Scale the whole group together so the sizes stay in proportion.
		const scale = Math.min((width - 4) / (right - left), (height - 4) / (bottom - top));
		return placed.map(({ item, x, y, r }) => ({
			item,
			x: width / 2 + (x - (left + right) / 2) * scale,
			y: height / 2 + (y - (top + bottom) / 2) * scale,
			r: r * scale
		}));
	}
</script>

<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';

	let {
		data, width = 600, height = 600, colorScheme = palette, showLabels = true,
		onBubbleClick, onBubbleHover, tooltipFormatter, class: className
	}: BubblePackingProps = $props();

	const circles = $derived(pack(data, width, height));
	const groups = $derived.by(() => {
		const colours = new SvelteMap<string, string>();
		for (const { group } of data) {
			if (group && !colours.has(group)) {
				colours.set(group, colorScheme[colours.size % colorScheme.length] ?? palette[0]);
			}
		}
		return colours;
	});

	// Compare the fill's luminance with the point where black and white give equal contrast.
	function labelInk(colour: string) {
		if (!/^#[0-9a-f]{6}$/i.test(colour)) return 'white';
		const [r, g, b] = [1, 3, 5].map(index => {
			const c = parseInt(colour.slice(index, index + 2), 16) / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? 'black' : 'white';
	}

	const bubbles = $derived(circles.map(circle => {
		const { item } = circle;
		const colour = item.color ?? groups.get(item.group ?? '') ?? colorScheme[0] ?? palette[0];
		return { ...circle, colour, ink: labelInk(colour) };
	}));

	let active = $state<string | null>(null);
	const selected = $derived(circles.find(circle => circle.item.id === active));
	let plot: SVGSVGElement;
	let tip = $state<HTMLDivElement>();

	$effect(() => {
		const bubble = selected;
		const note = tip;
		if (!bubble || !note) return;

		const position = () => {
			const frame = plot.getBoundingClientRect();
			const scale = frame.width / width;
			const x = bubble.x * scale;
			const y = bubble.y * scale;
			const w = note.offsetWidth;
			const h = note.offsetHeight;
			// Keep the note near the centre, flipping below if the upper edge is out of view.
			const top = Math.max(0, -frame.top);
			const bottom = Math.min(frame.height, window.innerHeight - frame.top);
			const near = y - h - 18 >= top ? y - h - 18 : y + 18;
			note.style.left = Math.max(0, Math.min(x - w / 2, frame.width - w)) + 'px';
			note.style.top = Math.max(0, Math.min(Math.max(top, near), bottom - h, frame.height - h)) + 'px';
		};

		position();
		const observer = new ResizeObserver(position);
		observer.observe(plot);
		observer.observe(note);
		window.addEventListener('scroll', position, true);
		window.addEventListener('resize', position);
		return () => {
			observer.disconnect();
			window.removeEventListener('scroll', position, true);
			window.removeEventListener('resize', position);
		};
	});

	function highlight(item: BubbleItem | null) {
		if (active === (item?.id ?? null)) return;
		active = item?.id ?? null;
		onBubbleHover?.(item);
	}

	function choose(item: BubbleItem) {
		highlight(item);
		onBubbleClick?.(item);
	}

	function keydown(event: KeyboardEvent, item: BubbleItem) {
		if (event.key === 'Escape') highlight(null);
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			choose(item);
		}
	}

	function shortName(name: string, radius: number) {
		const limit = Math.floor(radius * 2.65 / Math.min(16, radius * 0.55));
		return name.length <= limit ? name : name.slice(0, limit - 1) + '…';
	}
</script>

<div class={['bubble-packing-container', className]} role="region" aria-label="Bubble packing visualization">
	<svg bind:this={plot} {width} {height} viewBox="0 0 {width} {height}" class="bubble-svg">
		{#each bubbles as { item, x, y, r, colour, ink } (item.id)}
			<g class="bubble-group" transform="translate({x}, {y})">
				<circle {r} fill={colour}
					class={['bubble-circle', { hovered: active === item.id }]}
					role="button" tabindex="0" aria-label="{item.label}: {item.value}"
					onmouseenter={() => highlight(item)} onmouseleave={() => highlight(null)}
					onfocus={() => highlight(item)} onblur={() => highlight(null)}
					onclick={() => choose(item)} onkeydown={event => keydown(event, item)} />
				{#if showLabels && r >= 20}
					<text fill={ink} class="bubble-label" text-anchor="middle" dominant-baseline="middle"
						aria-hidden="true" font-size={Math.min(16, r * 0.55)} pointer-events="none">
						{shortName(item.label, r)}
					</text>
				{/if}
			</g>
		{/each}
	</svg>
	{#if selected}
		<div bind:this={tip} class="tfe-bubble-tip" role="tooltip" aria-live="polite">
			{tooltipFormatter?.(selected.item) ?? selected.item.label + ': ' + selected.item.value.toLocaleString()}
		</div>
	{/if}
	{#if groups.size > 1}
		<div class="legend">
			{#each groups as [group, color] (group)}
				<div class="legend-item">
					<div class="legend-color" style:background-color={color}></div>
					<span class="legend-label">{group}</span>
				</div>
			{/each}
		</div>
	{/if}
</div>
<style>
	.bubble-packing-container {
		color-scheme: light dark;
		display: inline-block;
		user-select: none;
		-webkit-user-select: none;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
		position: relative;
		max-width: 100%;
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}
	:global([data-theme='light']) .bubble-packing-container { color-scheme: light; }
	:global([data-theme='dark']) .bubble-packing-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .bubble-packing-container { color-scheme: light; }
	.bubble-svg {
		display: block;
		max-width: 100%;
		height: auto;
	}
	.bubble-group {
		cursor: default;
	}
	.bubble-circle {
		stroke: light-dark(rgba(255, 255, 255, 0.4), rgba(0, 0, 0, 0.3));
		stroke-width: 2px;
		cursor: pointer;
		transition:
			stroke-width 0.2s ease,
			stroke 0.2s ease;

	}
	.bubble-circle:hover,
	.bubble-circle.hovered {
		stroke-width: 3px;
		stroke: light-dark(rgba(255, 255, 255, 0.9), rgba(0, 0, 0, 0.5));
	}
	.bubble-circle:focus {
		outline: none;
		stroke: #0969da;
		stroke-width: 3px;
	}
	.bubble-label {
		font-family: system-ui, sans-serif;
		font-weight: 600;
	}
	.tfe-bubble-tip {
		position: absolute;
		top: 0;
		left: 0;
		width: max-content;
		max-width: 100%;
		box-sizing: border-box;
		overflow-wrap: anywhere;
		background: #141724;
		color: white;
		padding: 6px 10px;
		border-radius: 6px;
		font-size: 13px;
		pointer-events: none;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 16px;
		justify-content: center;
	}
	.legend-item {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.legend-color {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		flex-shrink: 0;
	}
	.legend-label {
		font-size: 12px;
		color: light-dark(#666, #adbac7);
	}
	@media (prefers-reduced-motion: reduce) {
		.bubble-circle {
			transition: none;
		}
	}
</style>
