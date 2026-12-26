<!-- Sunburst shows how a total divides into branches. Start with <Sunburst data={tree} />. Only Svelte 5 is needed. -->
<script module lang="ts">
	export interface SunburstNode {
		id?: string;
		name: string;
		value?: number;
		color?: string;
		children?: SunburstNode[];
	}

	export interface SunburstProps {
		data: SunburstNode;
		width?: number;
		height?: number;
		colorScheme?: string[];
		showLabels?: boolean;
		onNodeClick?: (node: SunburstNode) => void;
		tooltipFormatter?: (node: SunburstNode) => string;
		class?: string;
	}

	interface Branch {
		key: string;
		node: SunburstNode;
		total: number;
		children: Branch[];
		parent: Branch | null;
	}

	// Add values from the leaves upwards. Index paths keep same-named siblings distinct.
	function branch(node: SunburstNode, key = '0', parent: Branch | null = null): Branch {
		const result: Branch = { node, key, parent, total: 0, children: [] };
		result.children = (node.children ?? []).map((child, i) => branch(child, key + '/' + i, result));
		result.total = result.children.length
			? result.children.reduce((sum, child) => sum + child.total, 0)
			: Math.max(0, node.value ?? 1);
		return result;
	}

	const circle = 2 * Math.PI;
	const palette = [
		'#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
		'#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1'
	];

	function trail(item: Branch): string {
		return item.parent ? trail(item.parent) + ' / ' + item.node.name : item.node.name;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let {
		data, width = 500, height = 500, colorScheme = palette, showLabels = true,
		onNodeClick, tooltipFormatter, class: className
	}: SunburstProps = $props();

	let current = $derived(branch(data));
	let back = $state<HTMLButtonElement>();
	let arcs: SVGGElement;
	let tooltip = $state('');
	const cx = $derived(width / 2);
	const cy = $derived(height / 2);
	const radius = $derived(Math.max(0, Math.min(cx, cy) - 10));
	// Reserve one band for the hole, one for children and a third if there are grandchildren.
	const band = $derived(radius / (current.children.some(child => child.children.length) ? 3 : 2));

	function point(angle: number, r: number) {
		return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
	}

	function segment(item: Branch, start: number, end: number, ring: number, index: number) {
		const inner = ring * band;
		const outer = inner + band;
		const span = end - start;
		// Put the name halfway around the slice and halfway between its two edges.
		const mid = (start + end) / 2;
		const [x, y] = point(mid, inner + band / 2);
		const degrees = mid * 180 / Math.PI;
		const angle = degrees > 90 && degrees < 270 ? degrees + 180 : degrees;

		function edge(r: number, clockwise: boolean) {
			const sweep = clockwise ? 1 : 0;
			const finish = point(clockwise ? end : start, r);
			// SVG skips an arc whose ends coincide. Draw a complete ring in two halves.
			if (span >= circle - 1e-10) {
				return `A${r},${r} 0 0 ${sweep} ${point(mid, r)} A${r},${r} 0 0 ${sweep} ${finish}`;
			}
			return `A${r},${r} 0 ${span > Math.PI ? 1 : 0} ${sweep} ${finish}`;
		}

		// Trace the outer edge clockwise, cross to the inner edge and follow it back.
		return {
			item, x, y, angle,
			path: `M${point(start, outer)} ${edge(outer, true)} L${point(end, inner)} ${edge(inner, false)}Z`,
			color: item.node.color ?? colorScheme[index % colorScheme.length] ?? palette[0],
			label: span > circle / 36 && inner + band / 2 > 20,
			description: item.node.name + ': ' + item.total.toLocaleString()
		};
	}

	const segments = $derived.by(() => {
		const result: ReturnType<typeof segment>[] = [];

		// Split the parent's angle in proportion to each child's share of the total.
		function divide(parent: Branch, start: number, span: number, ring: number) {
			let angle = start;
			parent.children.forEach((child, i) => {
				if (!child.total) return;
				const size = span * child.total / parent.total;
				result.push(segment(child, angle, angle + size, ring, i));
				if (ring === 1) divide(child, angle, size, 2);
				angle += size;
			});
		}

		divide(current, 0, circle, 1);
		return result;
	});

	function describe(part: ReturnType<typeof segment>) {
		const count = part.item.children.length;
		const detail = count ? ` (${count} ${count === 1 ? 'item' : 'items'})` : '';
		tooltip = tooltipFormatter?.(part.item.node) ?? part.description + detail;
	}

	async function choose(part: ReturnType<typeof segment>) {
		onNodeClick?.(part.item.node);
		if (!part.item.children.length) return describe(part);
		tooltip = '';
		current = part.item;
		await tick();
		back?.focus({ preventScroll: true });
	}

	async function up() {
		if (!current.parent) return;
		const previous = current.key;
		tooltip = '';
		current = current.parent;
		await tick();
		arcs.querySelector<SVGPathElement>(`[data-node="${previous}"]`)?.focus({ preventScroll: true });
	}

	function keydown(event: KeyboardEvent, activate: () => void) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			activate();
		} else if (event.key === 'Escape') {
			tooltip = '';
			up();
		}
	}
</script>

<div class={['sunburst-container', className]} role="region" aria-label="Sunburst chart: {data.name}">
	<div class="breadcrumb" aria-live="polite">
		<span class="breadcrumb-path" title={trail(current)}>{trail(current)}</span>
		{#if current.parent}
			<button bind:this={back} type="button" class="zoom-out-btn" onclick={up}
				onkeydown={event => { if (event.key === 'Escape') up(); }} aria-label="Zoom out to parent">
				← Back
			</button>
		{/if}
	</div>

	<svg {width} {height} viewBox="0 0 {width} {height}" class="sunburst-svg">
		<g bind:this={arcs} class="arcs">
			{#each segments as part (part.item.key)}
				<path d={part.path} data-node={part.item.key} fill={part.color}
					class={['arc', { clickable: part.item.children.length || onNodeClick }]}
					role="button" tabindex="0" aria-label={part.description}
					onclick={() => choose(part)} onkeydown={event => keydown(event, () => choose(part))}
					onmouseenter={() => describe(part)} onmouseleave={() => tooltip = ''}
					onfocus={() => describe(part)} onblur={() => tooltip = ''} />
			{/each}
		</g>
		{#if showLabels}
			<g class="labels" aria-hidden="true">
				{#each segments as part (part.item.key)}
					{#if part.label}
						<text x={part.x} y={part.y} class="label"
							transform="rotate({part.angle}, {part.x}, {part.y})">{part.item.node.name}</text>
					{/if}
				{/each}
			</g>
		{/if}
		{#if current.parent}
			<circle {cx} {cy} r={radius * 0.15} class="center-circle" role="button"
				tabindex="0" aria-label="Click to zoom out" onclick={up} onkeydown={event => keydown(event, up)} />
			<text x={cx} y={cy} class="center-text" aria-hidden="true">↑</text>
		{/if}
	</svg>
	{#if tooltip}
		<div class="tfe-sunburst-tip" role="tooltip" aria-live="polite">{tooltip}</div>
	{/if}
</div>
<style>
	.sunburst-container {
		color-scheme: light dark;
		display: inline-block;
		position: relative;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
		user-select: none;
		-webkit-user-select: none;
		max-width: 100%;
		box-sizing: border-box;
	}
	:global([data-theme='light']) .sunburst-container { color-scheme: light; }
	:global([data-theme='dark']) .sunburst-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .sunburst-container { color-scheme: light; }
	.breadcrumb {
		font-size: 14px;
		color: light-dark(#374151, #f3f4f6);
		padding: 8px 12px;
		background: light-dark(#f3f4f6, #374151);
		border-radius: 6px;
		margin-bottom: 12px;
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		word-break: break-word;
		max-width: 100%;
		box-sizing: border-box;
	}
	.breadcrumb-path {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.zoom-out-btn {
		background: light-dark(#e5e7eb, #4b5563);
		border: none;
		padding: 4px 10px;
		border-radius: 4px;
		font-size: 13px;
		cursor: pointer;
		color: light-dark(#374151, #f3f4f6);
		transition: background-color 0.15s ease;
		flex-shrink: 0;
	}
	.zoom-out-btn:hover {
		background: light-dark(#d1d5db, #6b7280);
	}
	@media (max-width: 480px) {
		.breadcrumb {
			font-size: 12px;
			padding: 6px 10px;
			gap: 6px;
		}
		.zoom-out-btn {
			font-size: 12px;
			padding: 3px 8px;
		}
	}
	.sunburst-svg {
		display: block;
		max-width: 100%;
		height: auto;
	}
	.arc {
		stroke: light-dark(#fff, #111827);
		stroke-width: 1px;
		transition:
			d var(--animation-duration, 750ms) ease-out,
			opacity 0.2s ease;
		opacity: 0.9;
	}
	.arc:hover {
		opacity: 1;
	}
	.arc.clickable {
		cursor: pointer;
	}
	.arc:focus {
		outline: none;
	}
	.arc:focus-visible {
		stroke: light-dark(#1d4ed8, #bfdbfe);
		stroke-width: 3px;
	}
	.label {
		font-size: 11px;
		fill: #fff;
		text-anchor: middle;
		dominant-baseline: middle;
		pointer-events: none;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
		transition:
			x var(--animation-duration, 750ms) ease-out,
			y var(--animation-duration, 750ms) ease-out,
			opacity 0.2s ease;
	}
	.center-circle {
		fill: light-dark(#f9fafb, #1f2937);
		stroke: light-dark(#d1d5db, #4b5563);
		stroke-width: 2px;
		cursor: pointer;
		transition: fill 0.2s ease;
	}
	.center-circle:hover {
		fill: light-dark(#e5e7eb, #374151);
	}
	.center-circle:focus {
		outline: none;
	}
	.center-circle:focus-visible {
		stroke: light-dark(#1d4ed8, #bfdbfe);
		stroke-width: 3px;
	}
	.center-text {
		font-size: 18px;
		fill: light-dark(#6b7280, #9ca3af);
		text-anchor: middle;
		dominant-baseline: middle;
		pointer-events: none;
	}
	.tfe-sunburst-tip {
		position: absolute;
		background: rgba(0, 0, 0, 0.9);
		color: white;
		padding: 6px 12px;
		border-radius: 6px;
		font-size: 13px;
		pointer-events: none;
		left: 50%;
		bottom: 0;
		transform: translateX(-50%);
		box-sizing: border-box;
		width: max-content;
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	@media (prefers-reduced-motion: reduce) {
		.arc,
		.label {
			transition: opacity 0.2s ease;
		}
		.center-circle,
		.zoom-out-btn {
			transition: none;
		}
	}
</style>
