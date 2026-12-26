<script module lang="ts">
	// Land sampled every three degrees from the Natural Earth world map in
	// Unovis. Each # is a land dot. No map request or library at runtime.
	const land = `
........................................................................................................................
........................................................................................................................
.................................######.....#########...................................................................
............................########..################...........#.##......................##...........................
.......................#.##.######...################.............................#...........#.##......................
...................###..#.#.##..##.......############.........................#........#########.###.#.....#............
.......##..............###..#.#######.....########...................#............##.############################.......
##...############################.#.###...#######................#########..########.###################################
..#...###########################.#.##.....####......##.........###.###################################################.
.....########################.....##........##................####.#############################################.#.###..
........#.....###############.....###.#...................#...#.##.########################################......#......
...............################...######..................#....##..######################################.......##......
.................################.#######................#.##.##############################################....#.......
...................###################.....................#################################################............
...................###################.....................#############.###..############################..............
...................##################....................#.###.#######...###.############################..#............
...................################......................###.....###..#######.######################.##.................
...................################......................###....#..#.#######..#######################.#...#.............
....................##############........................#####.........############################....##..............
.....................############........................########..##..#############################...#................
.......................#####....#.......................###############.####.########################...................
........................####...........................######################...####################....................
.........................##......#.....................#################.#######...###############......................
.........................###..#.....#..................#################..#####.....####...####.#.......................
...........................####........................##################.####......###....#.###....#...................
..............................##......................######################.........##.......##........................
...............................#...###.................######################........##........#........................
..................................######................#####################........................#..................
..................................#########..............#.....#############................#.....##....................
..................................#########....................############..................##.###.....................
.................................#########.##..................###########....................#..##.#.#.#...............
.................................##############.................#########.....................#.....#....###............
.................................###############................#########.......................##........###...........
..................................##############.................########...............................................
..#................................############.................##########..#..........................##..#............
....................................###########.................#########..##........................#######............
.....................................##########.................########...#........................#########...........
.....................................#########...................#######..##......................############..........
....................................########.....................######...........................#############.........
....................................########.....................######...........................#############.........
....................................#######.......................####.............................############.........
....................................######........................#................................#......####..........
...................................######..................................................................###........#.
...................................####...............................................................................#.
....................................##...............................................................................#..
...................................###..............................................................................#...
...................................##...................................................................................
...................................##...................................................................................
........................................................................................................................
........................................................................................................................
........................................................................................................................
........................................................................................................................
.....................................#.....................................#####........####################............
....................................###.......................#.##....#############.##############################......
...........................#####.#..####...............#############################################################....
..........###########################.............################################################################......
......#...#########################.##.....###....###############################################################.......
.........##############################..##########################################################################.....
########################################################################################################################
########################################################################################################################
`.trim().split('\n');
	const rad = Math.PI / 180;
	const dots = land.flatMap((line, row) => {
		const lat = (88.5 - row * 3) * rad;
		const stride = Math.round(1 / Math.cos(lat));
		return [...line].flatMap((pixel, col) =>
			pixel === '#' && col % stride === 0
				? [{ y: Math.sin(lat), ring: Math.cos(lat), lon: (col * 3 - 178.5) * rad }]
				: []
		);
	});

	export interface GlobePresenceProps {
		markers?: GlobeMarker[];
		autoRotate?: boolean;
		rotationSpeed?: number;
		interactive?: boolean;
		theme?: 'dark' | 'light';
		class?: string;
	}
	export interface GlobeMarker {
		id: string;
		name: string;
		lat: number;
		long: number;
		value?: number;
		color?: string;
		label?: string;
	}

</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { devicePixelRatio } from 'svelte/reactivity/window';

	let {
		markers = [],
		autoRotate = true,
		rotationSpeed = 0.005,
		interactive = true,
		theme = 'dark',
		class: className = ''
	}: GlobePresenceProps = $props();

	let canvas: HTMLCanvasElement;
	let size = $state(0);
	let angle = $state(0);
	let reduced = $state(true);
	let visible = $state(false);
	let pointer = $state<number>();
	let lastX = 0;
	let hover = $state<{ x: number; y: number }>();

	export function turnTo(longitude: number) {
		angle = longitude * rad;
		hover = undefined;
	}

	onMount(() => {
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => (reduced = motion.matches);
		update();
		motion.addEventListener('change', update);
		const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
		observer.observe(canvas);
		return () => {
			observer.disconnect();
			motion.removeEventListener('change', update);
		};
	});

	$effect(() => {
		if (!visible || reduced || !autoRotate || !rotationSpeed || pointer !== undefined) return;
		let last = performance.now();
		let frame = requestAnimationFrame(tick);
		function tick(now: number) {
			// Preserve the original radians per 60 Hz frame on faster displays.
			angle += rotationSpeed * Math.max(0, Math.min(50, now - last)) * .06;
			last = now;
			frame = requestAnimationFrame(tick);
		}
		return () => cancelAnimationFrame(frame);
	});

	$effect(() => {
		if (!size || !visible) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const pixels = Math.round(size * (devicePixelRatio.current ?? 1));
		if (canvas.width !== pixels || canvas.height !== pixels) {
			canvas.width = canvas.height = pixels;
		}
		ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
		ctx.clearRect(0, 0, size, size);
		const dark = theme === 'dark';
		const centre = size / 2;
		const radius = size * .437;
		const ocean = ctx.createRadialGradient(size * .32, size * .25, 0, centre, centre, radius);
		ocean.addColorStop(0, dark ? '#136888' : '#ffffff');
		ocean.addColorStop(.88, dark ? '#0a2148' : '#bcdff9');
		ocean.addColorStop(1, dark ? '#164b7a' : '#93c5ea');
		ctx.beginPath();
		ctx.arc(centre, centre, radius, 0, 2 * Math.PI);
		ctx.fillStyle = ocean;
		ctx.fill();
		ctx.strokeStyle = dark ? '#67d7fd' : '#468ab8';
		ctx.stroke();

		ctx.fillStyle = dark ? '#85e0dc' : '#185e78';
		ctx.beginPath();
		for (const dot of dots) {
			const lon = dot.lon - angle;
			const depth = Math.cos(lon);
			if (depth <= 0) continue;
			const x = centre + radius * dot.ring * Math.sin(lon);
			const y = centre - radius * dot.y;
			const r = radius * .017 * Math.sqrt(depth);
			ctx.moveTo(x + r, y);
			ctx.arc(x, y, r, 0, Math.PI * 2);
		}
		ctx.fill();

		const pins = markers.flatMap(marker => {
			const lon = marker.long * rad - angle;
			if (Math.cos(lon) <= 0) return [];
			const x = centre + radius * Math.cos(marker.lat * rad) * Math.sin(lon);
			const y = centre - radius * Math.sin(marker.lat * rad);
			const near = hover && Math.hypot(hover.x - x, hover.y - y) < 14;
			ctx.beginPath();
			ctx.arc(x, y, near ? 7 : 5, 0, Math.PI * 2);
			ctx.fillStyle = marker.color || (dark ? '#ffbf43' : '#bd3017');
			ctx.fill();
			ctx.strokeStyle = dark ? '#061530' : '#fff';
			ctx.lineWidth = 2;
			ctx.stroke();
			return [{ marker, x, y, near }];
		});

		// Keep names inside the canvas and give the hovered city first pick.
		ctx.font = '600 13px system-ui';
		ctx.textBaseline = 'middle';
		const boxes: { left: number; right: number; y: number }[] = [];
		for (const { marker, x, y, near } of pins.sort((a,b) => Number(b.near) - Number(a.near))) {
			const text = near ? marker.name : marker.label ?? marker.name;
			const width = Math.ceil(ctx.measureText(text).width) + 16;
			if (width + 8 > size || y < 13 || y > size - 13) continue;
			const left = [x + 10, x - width - 10].find(l => l >= 3 && l + width <= size - 3 &&
				!boxes.some(b => Math.abs(b.y - y) < 28 && b.right > l - 4 && b.left < l + width + 4) &&
				!pins.some(p => Math.abs(p.y - y) < 20 && p.x > l - 8 && p.x < l + width + 8));
			if (left === undefined) continue;
			boxes.push({ left, right: left + width, y });
			ctx.beginPath();
			ctx.roundRect(left, y - 12, width, 24, 6);
			ctx.fillStyle = dark ? '#061530' : '#ffffff';
			ctx.fill();
			ctx.fillStyle = dark ? '#ffffff' : '#061530';
			ctx.fillText(text, left + 8, y);
		}
	});

	function start(e: PointerEvent) {
		if (!interactive || !e.isPrimary || e.button !== 0) return;
		canvas.setPointerCapture(e.pointerId);
		pointer = e.pointerId;
		lastX = e.clientX;
	}

	function move(e: PointerEvent) {
		if (!interactive || !e.isPrimary) return;
		if (pointer === e.pointerId) {
			angle -= (e.clientX - lastX) * 4 / size;
			lastX = e.clientX;
		}
		hover = { x: e.offsetX, y: e.offsetY };
	}
</script>

<div class={['globe-container', theme, className]} bind:clientWidth={size}>
	<canvas bind:this={canvas} aria-hidden="true" class={{ draggable: interactive }}
		onpointerdown={start} onpointermove={move}
		onpointerleave={() => (hover = undefined)}
		onlostpointercapture={() => (pointer = undefined)}></canvas>
	<div class="globe-sr-only">
		<h3>Global Presence Locations</h3>
		<ul>
			{#each markers as marker (marker.id)}
				<li>{marker.name}: {marker.lat}, {marker.long} {marker.label ? '(' + marker.label + ')' : ''}</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	.globe-container {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 1rem;
		background: radial-gradient(circle, #165688, #07152d 73%);
	}
	.light { background: radial-gradient(circle, #a2cfef, #edf7ff 73%); }
	canvas { display: block; width: 100%; height: 100%; }
	.draggable { cursor: grab; touch-action: pan-y pinch-zoom; }
	.draggable:active { cursor: grabbing; }
	.globe-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
