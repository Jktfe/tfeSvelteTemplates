<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import PathMarquee from '$lib/components/PathMarquee.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/pathmarquee')!;

	const loop = 'M -80 330 C 130 330 250 390 400 390 C 640 390 650 80 450 80 C 250 80 260 390 500 390 C 650 390 770 330 980 330';
	const picture = (name: string) => asset(`/img/${name}.webp`);
	// One clear subject each, so they still read when small and tilted.
	const pictures = {
		'cardstack/ocean-waves': 'The sea',
		'photos/duck': 'A duck',
		'photos/umbrella': 'An umbrella',
		'photos/cat': 'A cat',
		'cardstack/forest-path': 'A forest path',
		'photos/sheep': 'A sheep',
		'photos/food-tomatoes': 'Tomatoes'
	};

	const heart = 'M 300 470 C 60 310 40 90 190 80 C 260 76 290 130 300 165 C 310 130 340 76 410 80 C 560 90 540 310 300 470 Z';
	const kindWords = ['tea', 'home', 'music', 'friends', 'rain', 'cake'];

	const lines = {
		Wave: 'M -60 150 Q 80 0 200 150 T 460 150 T 720 150',
		Infinity: 'M 300 150 C 380 20 540 20 540 150 C 540 280 380 280 300 150 C 220 20 60 20 60 150 C 60 280 220 280 300 150 Z',
		Stairs: 'M -60 250 H 120 V 190 H 260 V 130 H 400 V 70 H 660'
	};
	let line = $state<keyof typeof lines>('Infinity');
	let duration = $state(20);
	let hoverSpeed = $state(0.25);
	let turn = $state(true);
	let reverse = $state(false);
	let showPath = $state(true);
	const colours = ['#e4572e', '#f3a712', '#29b6a8', '#3d7dd8', '#a05cc9'];
	let howMany = $state(5);
	const beads = $derived(colours.slice(0, howMany));
</script>

<svelte:head><title>PathMarquee — TFE / Svelte Templates</title></svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS', 'SVG', 'Motion']}
	codeExplanation="The browser moves each item along your line with CSS offset-path. Hover, and JavaScript eases them all to a slower speed.">
	{#snippet demo()}
		<section class="gallery">
			<h3>A gallery on a roller coaster</h3>
			<p>Move your mouse over it and it slows down so you can look. Click a picture to open it, or press Tab to bring each one to the middle.</p>
			<PathMarquee items={Object.entries(pictures)} path={loop} viewBox="0 -20 900 520" duration={40} repeat={2} label="Pictures">
				{#snippet children([name, alt])}
					<a href={picture(name)}><img src={picture(name)} {alt} width="120" height="120" /></a>
				{/snippet}
			</PathMarquee>
		</section>

		<section class="hearts">
			<h3>Words around a heart</h3>
			<p>A closed line has no start or end, so it goes round for ever.</p>
			<div class="small">
				<PathMarquee items={kindWords} path={heart} viewBox="0 0 600 520" duration={36} repeat={2} label="Things we love">
					{#snippet children(word)}<span class="word">{word}</span>{/snippet}
				</PathMarquee>
			</div>
		</section>

		<section>
			<h3>Try it yourself</h3>
			<div class="controls">
				<label>Line
					<select bind:value={line}>
						{#each Object.keys(lines) as name (name)}<option>{name}</option>{/each}
					</select>
				</label>
				<label>Colours: {howMany} <input type="range" min="1" max="5" bind:value={howMany} /></label>
				<label>One trip: {duration}s <input type="range" min="5" max="60" bind:value={duration} /></label>
				<label>Speed on hover: {hoverSpeed} <input type="range" min="0" max="2" step="0.25" bind:value={hoverSpeed} /></label>
				<label><input type="checkbox" bind:checked={turn} /> Turn with the line</label>
				<label><input type="checkbox" bind:checked={reverse} /> Go backwards</label>
				<label><input type="checkbox" bind:checked={showPath} /> Show the line</label>
			</div>
			<PathMarquee items={beads} path={lines[line]} viewBox="0 0 600 300" repeat={3} label="Coloured arrows"
				{duration} {hoverSpeed} {turn} {reverse} {showPath}>
				{#snippet children(colour)}<span class="bead" style:background={colour}>→</span>{/snippet}
			</PathMarquee>
		</section>
		<p>Just want a straight line? See <a href={resolve('/marquee', {})}>Marquee</a>.</p>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>items</code></td><td>T[]</td><td>—</td><td>What travels along the line.</td></tr>
				<tr><td><code>children</code></td><td>Snippet</td><td>—</td><td>How to draw one item.</td></tr>
				<tr><td><code>path</code></td><td>string</td><td>—</td><td>The line: the <code>d</code> of an SVG path.</td></tr>
				<tr><td><code>viewBox</code></td><td>string</td><td>0 0 100 100</td><td>The size of the drawing the line came from.</td></tr>
				<tr><td><code>duration</code></td><td>number</td><td>30</td><td>Seconds for one trip along the line.</td></tr>
				<tr><td><code>repeat</code></td><td>number</td><td>3</td><td>How many times to show the list.</td></tr>
				<tr><td><code>reverse</code></td><td>boolean</td><td>false</td><td>Travel the other way.</td></tr>
				<tr><td><code>hoverSpeed</code></td><td>number</td><td>0.25</td><td>Speed under the mouse. 1 is full speed, 0 stops.</td></tr>
				<tr><td><code>turn</code></td><td>boolean</td><td>true</td><td>Turn items to follow the line.</td></tr>
				<tr><td><code>showPath</code></td><td>boolean</td><td>false</td><td>Draw the line too.</td></tr>
				<tr><td><code>label</code></td><td>string</td><td>Moving gallery</td><td>What this is, for screen readers.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	section { display: grid; grid-template-columns: minmax(0, 1fr); margin-block-end: 2.5rem; }
	h3 { margin: 0 0 .3rem; color: var(--fg-1); font: 700 clamp(1.3rem, 3.6vw, 2.2rem) Georgia, serif; }
	p { margin: 0 0 .75rem; color: var(--fg-2); font-size: .9rem; }
	img { display: block; border: 5px solid #fff; border-radius: 6px; background: #fff; object-fit: cover; box-shadow: 0 10px 24px rgb(0 0 0 / .28); }
	a:has(img) { display: block; border-radius: 6px; }
	a:has(img):focus-visible { outline: 4px solid var(--accent); outline-offset: 3px; }
	.small { inline-size: min(100%, 32rem); margin-inline: auto; }
	.word { color: light-dark(#c2264b, #ff8fa8); font: italic 700 34px Georgia, serif; }
	:global([data-theme='light']) .word { color-scheme: light; }
	:global([data-theme='dark']) .word { color-scheme: dark; }
	.controls { display: flex; flex-wrap: wrap; gap: .6rem 1.25rem; margin-block-end: .75rem; color: var(--fg-1); font-size: .85rem; }
	.controls label { display: flex; align-items: center; gap: .4rem; }
	.bead { display: grid; place-items: center; inline-size: 44px; block-size: 30px; border-radius: 8px; color: #000; font-weight: 700; }
</style>
