<!-- LineChart compares series in equally spaced columns. Pass {series}. No extra packages needed. -->
<script lang="ts">
	interface LineSeries {
		name: string;
		colour: string;
		points: { x: number; y: number | null }[];
	}
	interface Props {
		series?: LineSeries[];
		height?: number;
		xLabel?: string;
		yLabel?: string;
		yTicks?: number;
		showDots?: boolean;
		showLegend?: boolean;
		formatX?: (x: number) => string;
		formatY?: (y: number) => string;
		ariaLabel?: string;
		class?: string;
	}

	let {
		series = [],
		height = 320,
		xLabel = '',
		yLabel = '',
		yTicks = 5,
		showDots = true,
		showLegend = true,
		formatX = (x) => String(x),
		formatY = defaultFormatY,
		ariaLabel,
		class: className = ''
	}: Props = $props();

	// Compact default for the value axis — keeps "12,000" as "12k" so ticks stay legible.
	function defaultFormatY(y: number): string {
		const abs = Math.abs(y);
		if (abs >= 1_000_000) return `${trim(y / 1_000_000)}m`;
		if (abs >= 1_000) return `${trim(y / 1_000)}k`;
		return trim(y);
	}
	function trim(n: number): string {
		return Number(n.toFixed(2)).toString();
	}

	// A column exists even when the only reading for that slot is missing.
	const columns = $derived.by(() => {
		const values = series.map(line => new Map(line.points.map(p => [p.x, p.y])));
		const keys = new Set(series.flatMap(line => line.points.map(p => p.x)));
		return [...keys].filter(Number.isFinite).sort((a, b) => a - b).map(x => ({
			x, label: formatX(x),
			values: values.map(map => {
				const y = map.get(x);
				return y != null && Number.isFinite(y) ? y : null;
			})
		}));
	});

	// Round the axis out to steps of 1, 2 or 5 times a power of ten.
	function nice(range: number, round: boolean) {
		const unit = 10 ** Math.floor(Math.log10(range));
		const f = range / unit;
		if (round) return unit * (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10);
		return unit * (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10);
	}

	const axis = $derived.by(() => {
		let min = Infinity, max = -Infinity;
		for (const { values } of columns) {
			for (const y of values) if (y !== null) {
				min = Math.min(min, y);
				max = Math.max(max, y);
			}
		}
		if (!Number.isFinite(min)) return null;
		if (min === max) {
			const pad = Math.abs(min) || 1;
			min -= pad;
			max += pad;
		}
		min = Math.min(min, 0);
		const target = Number.isFinite(yTicks) ? Math.min(50, Math.max(2, yTicks)) : 5;
		const step = nice(nice(max - min, false) / (target - 1), true);
		if (!Number.isFinite(step) || step <= 0) return null;
		const low = Math.floor(min / step), high = Math.ceil(max / step);
		if (!Number.isFinite(high - low) || high === low) return null;
		const ticks = Array.from({ length: high - low + 1 }, (_, i) => Number(((low + i) * step).toPrecision(12)));
		return { min: low * step, max: high * step, ticks };
	});

	let width = $state(640);
	const left = 52, top = 16;
	const bottom = $derived(Math.max(top + 10, height - 40));
	function yPos(value: number) {
		if (!axis) return bottom;
		return bottom - (value - axis.min) / (axis.max - axis.min) * (bottom - top);
	}

	// Use the right margin for names only when every endpoint has room.
	const ends = $derived(columns.at(-1)?.values.map(y => y === null ? null : yPos(y)) ?? []);
	const namesFit = $derived(showLegend && series.length > 1 &&
		series.every(line => line.name.length <= 14) &&
		ends.every((y, i) => y !== null && ends.slice(0, i).every(other => other !== null && Math.abs(other - y) >= 20)));
	const direct = $derived(namesFit && width >= 580);
	const right = $derived(Math.max(left + 10, width - (direct ? 130 : 18)));
	const last = $derived(columns.length - 1);
	const step = $derived((right - left) / Math.max(last, 1));
	const xPos = (i: number) => last ? left + step * i : (left + right) / 2;
	const patterns = ['', '8 4', '2 4', '9 4 2 4'];

	const lines = $derived(series.map((line, index) => {
		const dots = [];
		let path = '';
		for (const [i, column] of columns.entries()) {
			const y = column.values[index];
			if (y === null) continue;
			// Start a new stroke after a gap. Keep isolated readings visible even without dots.
			const start = columns[i - 1]?.values[index] == null;
			const isolated = start && columns[i + 1]?.values[index] == null;
			const cx = xPos(i), cy = yPos(y);
			path += (start ? 'M' : 'L') + cx.toFixed(2) + ',' + cy.toFixed(2);
			if (showDots || isolated) dots.push({ cx, cy, i });
		}
		return { ...line, path, dots, pattern: patterns[index % patterns.length] };
	}));

	// Reserve a slot for each printed label. The readout still covers every column.
	const stride = $derived(Math.max(1, Math.ceil(26 / step)));
	const labelWidth = $derived(Math.min(step * stride, right - left, 96));
	const labels = $derived(columns.map((column, i) => ({ text: column.label, x: xPos(i), i }))
		.filter(({ i }) => i === last || (i % stride === 0 && last - i >= stride)));

	let index = $state<number | null>(null);
	let held = $state(false);
	let plot = $state<HTMLDivElement>();
	const active = $derived(index === null ? null : columns[index]);
	const cursor = $derived(xPos(index ?? 0));
	const name = $derived(ariaLabel ?? 'Line chart: ' + series.map(line => line.name).join(', '));
	const reading = (y: number | null) => y === null ? '—' : formatY(y);
	function clear() {
		index = null;
		held = false;
	}
	function point(clientX: number) {
		const x = clientX - plot!.getBoundingClientRect().left;
		index = Math.min(last, Math.max(0, Math.round((x - left) / step)));
	}
	function navigate(event: KeyboardEvent) {
		switch (event.key) {
			case 'Home': index = 0; break;
			case 'End': index = last; break;
			case 'ArrowRight': index = Math.min(last, (index ?? -1) + 1); break;
			case 'ArrowLeft': index = Math.max(0, (index ?? last + 1) - 1); break;
			case 'Escape': clear(); return;
			default: return;
		}
		event.preventDefault();
		held = true;
	}
</script>

<svelte:window onpointerdown={event => { if (held && !plot?.contains(event.target as Node)) clear(); }} />

<div class={['lc', className]}>
	{#if axis}
		<!-- The plot takes arrow keys. The table below also exposes every reading. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div class="lc-plot" role="application" aria-label={name} tabindex="0" bind:this={plot} bind:clientWidth={width}
			onkeydown={navigate} onblur={clear}
			onpointermove={e => { if (!held && e.pointerType === 'mouse') point(e.clientX); }}
			onpointerleave={() => { if (!held) clear(); }}
			onclick={e => {
				if (held) clear();
				else { point(e.clientX); held = true; }
			}}>
			<svg class="lc-svg" width="100%" {height} preserveAspectRatio="none" viewBox="0 0 {width} {height}" aria-hidden="true">
				{#each axis.ticks as tick, i (i)}
					<line class="lc-grid" x1={left} x2={right} y1={yPos(tick)} y2={yPos(tick)} />
					<text class="lc-tick" x={left - 8} y={yPos(tick)} text-anchor="end" dy=".35em">{formatY(tick)}</text>
				{/each}
				<path class="lc-axis" d="M{left},{top}V{bottom}H{right}" fill="none" />
				{#if xLabel}<text class="lc-tick" x={(left + right) / 2} y={height - 4} text-anchor="middle">{xLabel}</text>{/if}
				{#if yLabel}<text class="lc-tick" transform="translate(12 {(top + bottom) / 2}) rotate(-90)" text-anchor="middle">{yLabel}</text>{/if}
				{#if active}
					<line class="lc-crosshair" x1={cursor} x2={cursor} y1={top} y2={bottom} />
				{/if}
				{#each lines as line, i (i)}
					<path class="lc-line" d={line.path} stroke={line.colour} stroke-dasharray={line.pattern || 'none'} fill="none" />
					{#each line.dots as dot (dot.i)}
						<circle class="lc-dot" cx={dot.cx} cy={dot.cy} r={dot.i === index ? 5 : 3} fill={line.colour} />
					{/each}
					{#if direct}
						<text class="lc-end" x={right + 9} y={ends[i] ?? top} dy=".35em">{line.name}</text>
					{/if}
				{/each}
			</svg>
			{#each labels as tick (tick.i)}
				<span class="lc-slot" aria-hidden="true" style:top={bottom + 6 + 'px'}
					style:width={Math.min(labelWidth, (width - tick.x) * 2) / width * 100 + '%'}
					style:left={tick.x / width * 100 + '%'}>{tick.text}</span>
			{/each}
			{#if active}
				<div class="lc-tooltip" aria-hidden="true" style:--x={cursor + 'px'}>
					<strong>{active.label}</strong>
					<ul role="list" class="lc-tooltip-list">
						{#each lines as line, i (i)}
							<li>{line.name} <b>{reading(active.values[i])}</b></li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>
		{#if showLegend}
			<ul role="list" class={['lc-legend', { replaceable: namesFit }]}>
				{#each lines as line, i (i)}
					<li class="lc-legend-item">
						<svg width="30" height="10" aria-hidden="true">
							<line y1="5" y2="5" x2="30" stroke={line.colour} stroke-width="3" stroke-dasharray={line.pattern || 'none'} />
						</svg>
						{line.name}
					</li>
				{/each}
			</ul>
		{/if}
		<div class="lc-sr-only">
			<div role="status">
				{#if held && active}
					{active.label}.
					{#each lines as line, i (i)}{line.name} {reading(active.values[i])}. {/each}
				{/if}
			</div>
			<table>
				<caption>{name}</caption>
				<thead><tr><th scope="col">{xLabel || 'X'}</th>
					{#each series as line, i (i)}<th scope="col">{line.name}</th>{/each}
				</tr></thead>
				<tbody>
					{#each columns as column (column.x)}
						<tr><th scope="row">{column.label}</th>
							{#each column.values as y, i (i)}<td>{reading(y)}</td>{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p>No data to display.</p>
	{/if}
</div>

<style>
	:global([data-theme='light']) .lc { color-scheme: light; }
	:global([data-theme='dark']) .lc { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .lc { color-scheme: light; }
	.lc {
		container-type: inline-size;
		position: relative;
		color-scheme: light dark;
		--paper: light-dark(#fff, #18191c);
		--tick: light-dark(#525965, #b5becf);
		background: var(--paper);
		color: light-dark(#242a36, #eef1f8);
		font: 0.875rem system-ui, sans-serif;
	}
	.lc-plot { position: relative; touch-action: pan-y pinch-zoom; }
	.lc-plot:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
	.lc-svg { display: block; }
	.lc-grid { stroke: light-dark(#e6e8ee, #323745); }
	.lc-axis { stroke: light-dark(#aab1bd, #60677a); }
	.lc-crosshair { stroke: var(--tick); stroke-dasharray: 4 4; }
	.lc-line { stroke-width: 2; stroke-linejoin: round; }
	.lc-tick, .lc-slot { font-size: 11px; fill: var(--tick); color: var(--tick); }
	.lc-slot { position: absolute; transform: translateX(-50%); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }
	.lc-end { font-size: 13px; font-weight: 600; fill: currentColor; }
	.lc-tooltip {
		position: absolute;
		top: 12px;
		width: min(100%, 12rem);
		box-sizing: border-box;
		left: clamp(0px, var(--x) - 6rem, max(0px, 100% - 12rem));
		border: 1px solid var(--tick);
		border-radius: 8px;
		padding: 0.5rem;
		background: var(--paper);
		pointer-events: none;
		overflow-wrap: anywhere;
	}
	ul { list-style: none; margin: 0; padding: 0; }
	.lc-tooltip-list li { display: flex; justify-content: space-between; gap: 0.4rem; }
	.lc-legend { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; margin-top: 0.5rem; }
	/* CSS picks the legend before JavaScript knows the chart width. */
	@container (min-width: 580px) {
		.lc-legend.replaceable { display: none; }
	}
	@container (width < 580px) {
		.lc-end { display: none; }
	}
	.lc-legend-item { display: flex; align-items: center; gap: 6px; overflow-wrap: anywhere; }
	.lc-legend-item svg { flex: none; }
	.lc-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
