<!-- RadialCluster draws a tree in rings. Start with <RadialCluster data={tree} />. Only Svelte 5 is needed. -->
<script module lang="ts">
	export interface RadialClusterNode {
		name: string;
		children?: RadialClusterNode[];
		value?: number;
	}

	export interface RadialClusterProps {
		data: RadialClusterNode;
		width?: number;
		height?: number;
		showLabels?: boolean;
		rotateLabels?: boolean;
		class?: string;
	}

	interface Branch {
		name: string;
		count: number;
		depth: number;
		parent: Branch | null;
		slot: number;
	}

	// Each leaf gets an equal slice of the circle. A parent sits at the average of its children's angles.
	function measure(root: RadialClusterNode) {
		const nodes: Branch[] = [];
		let leaves = 0;
		let levels = 0;

		function visit({ name, children = [] }: RadialClusterNode, parent: Branch | null): number {
			const depth = parent ? parent.depth + 1 : 0;
			const node = { name, depth, parent, count: children.length, slot: 0 };
			nodes.push(node);
			levels = Math.max(levels, depth);

			if (children.length) {
				const slots = children.map(child => visit(child, node));
				node.slot = slots.reduce((sum, slot) => sum + slot, 0) / slots.length;
			} else {
				node.slot = leaves + 0.5;
				leaves++;
			}
			return node.slot;
		}

		visit(root, null);
		return { nodes, leaves, levels };
	}
</script>

<script lang="ts">
	let {
		data, width = 800, height = 800, showLabels = true, rotateLabels = true,
		class: className
	}: RadialClusterProps = $props();

	const tree = $derived(measure(data));
	let depth = $derived(tree.levels);
	const radius = $derived(Math.max(1, Math.min(width, height) / 2 - 70));

	// All leaves reach the rim, even on shorter branches.
	function distance(node: Branch) {
		if (!node.parent) return 0;
		return node.count ? radius * node.depth / tree.levels : radius;
	}

	// Start at twelve o’clock and count slots clockwise.
	function point(node: Branch, r = distance(node)) {
		const radians = node.slot * 2 * Math.PI / tree.leaves;
		return [width / 2 + r * Math.sin(radians), height / 2 - r * Math.cos(radians)];
	}

	function place(node: Branch) {
		const { parent, slot } = node;
		const [x, y] = point(node);
		const degrees = slot * 360 / tree.leaves;
		const left = degrees >= 180;
		// Turn the labels on the left half around so they read upright.
		const rotation = rotateLabels && parent ? degrees - 90 + (left ? 180 : 0) : 0;
		const anchor: "middle" | "end" | "start" = !parent ? 'middle' : left ? 'end' : 'start';
		let path = '';
		if (parent) {
			// Bend the link halfway between the two rings, keeping each end pointing outwards.
			const mid = (distance(parent) + distance(node)) / 2;
			path = `M${point(parent)}C${point(parent, mid)} ${point(node, mid)} ${x},${y}`;
		}
		return { ...node, x, y, path, anchor, rotation, offset: !parent ? 0 : left ? -6 : 6 };
	}

	const nodes = $derived(tree.nodes.filter(node => node.depth <= depth).map(place));
	let active = $state<number | null>(null);
	const selected = $derived(active === null ? null : nodes[active]);

	function keydown(event: KeyboardEvent, index: number) {
		if (event.key === 'Escape') active = null;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			active = index;
		}
	}
</script>

<div class={['radial-cluster-container', className]} role="region" aria-label="Radial cluster diagram of {data.name}">
	{#if tree.levels > 1}
		<div class="layer-controls" role="group" aria-label="Layer depth controls">
			<button type="button" class="layer-btn" onclick={() => depth--} disabled={depth === 0}
				aria-label="Show fewer layers">−</button>
			<span class="layer-count" aria-live="polite">{depth} {depth === 1 ? 'ring' : 'rings'}</span>
			<button type="button" class="layer-btn" onclick={() => depth++} disabled={depth === tree.levels}
				aria-label="Show more layers">+</button>
		</div>
	{/if}

	<svg {width} {height} viewBox="0 0 {width} {height}" class="radial-cluster-svg">
		<g class="links" fill="none" stroke="var(--rc-link)" style:stroke-opacity="var(--rc-opacity, 0.4)"
			style:stroke-width="var(--rc-width, 1.5)">
			{#each nodes as node (node)}
				{#if node.path}<path class="link" d={node.path} />{/if}
			{/each}
		</g>
		<g class="nodes">
			{#each nodes as node, i (node)}
				<g class="node" transform="translate({node.x}, {node.y})" role="button" tabindex="0"
					aria-label="{node.name}{node.count ? '' : ' (leaf)'}"
					onmouseenter={() => active = i} onmouseleave={() => active = null}
					onfocus={() => active = i} onblur={() => active = null}
					onclick={() => active = i} onkeydown={event => keydown(event, i)}>
					<circle r="12" fill="transparent" />
					<circle class="node-circle" r="2.5"
						fill={node.count ? 'var(--rc-parent)' : 'var(--rc-leaf)'} />
				</g>
			{/each}
		</g>
		{#if showLabels}
			<g class="labels" aria-hidden="true" font-size="var(--rc-size, 11px)" fill="var(--rc-label)">
				{#each nodes as node (node)}
					<text class="label" transform="translate({node.x}, {node.y}) rotate({node.rotation})"
						text-anchor={node.anchor} dy="0.31em" dx={node.offset}>
						<tspan stroke="var(--rc-halo)" stroke-width={node.parent ? 3 : 9} paint-order="stroke">{node.name}</tspan>
					</text>
				{/each}
			</g>
		{/if}
	</svg>
	{#if selected}
		<div class="tfe-radial-tip" role="tooltip" aria-live="polite">
			<strong>{selected.name}</strong> · Depth {selected.depth} · {selected.count ? 'Children: ' + selected.count : 'Leaf'}
		</div>
	{/if}
</div>
<style>
	.radial-cluster-container {
		color-scheme: light dark;
		--rc-parent: var(--cluster-parent, light-dark(#555, #e2e8f0));
		--rc-leaf: var(--cluster-leaf, light-dark(#999, #a5b4fc));
		--rc-link: var(--cluster-link, light-dark(#555, #cbd5e1));
		--rc-label: var(--cluster-label, light-dark(#333, #f1f5f9));
		--rc-halo: light-dark(white, #18191c);
		position: relative;
		display: inline-block;
		max-width: 100%;
	}
	:global([data-theme='light']) .radial-cluster-container { color-scheme: light; }
	:global([data-theme='dark']) .radial-cluster-container { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .radial-cluster-container { color-scheme: light; }
	.radial-cluster-svg {
		display: block;
		max-width: 100%;
		height: auto;
	}
	.layer-controls {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		color: var(--rc-label);
	}
	.layer-btn {
		flex: 0 0 auto;
		min-width: 44px;
		min-height: 44px;
		border: 1px solid var(--border, light-dark(#798292, #8995a8));
		border-radius: 2em;
		background: var(--surface, light-dark(white, #1f2937));
		color: inherit;
		font: inherit;
		font-size: 1.25rem;
		cursor: pointer;
	}
	@media (hover: hover) {
		.layer-btn:hover:not(:disabled) {
			border-color: currentColor;
			outline: 2px solid currentColor;
			outline-offset: 2px;
		}
	}
	.layer-btn:focus-visible {
		border-color: currentColor;
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	.layer-btn:disabled { opacity: 0.45; cursor: default; }
	.layer-count { min-width: 0; width: 4em; text-align: center; overflow-wrap: anywhere; }
	.node-circle { r: var(--rc-radius, 2.5px); }
	.node { cursor: pointer; }
	.node:focus .node-circle, .node:hover .node-circle {
		stroke: var(--rc-label);
		stroke-width: 2;
		r: 4px;
	}
	.labels { pointer-events: none; font-family: inherit; }
	.label:first-child { font-weight: 700; }
	.tfe-radial-tip {
		position: absolute;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		width: max-content;
		max-width: 100%;
		overflow-wrap: anywhere;
		box-sizing: border-box;
		background: #18191c;
		color: white;
		font: 13px system-ui;
		padding: 6px 10px;
		border-radius: 6px;
		pointer-events: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.layer-btn { transition: none; }
	}
</style>
