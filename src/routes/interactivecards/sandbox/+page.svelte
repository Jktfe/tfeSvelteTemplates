<script lang="ts">
	import InteractiveCards from '$lib/components/InteractiveCards.svelte';

	// Photographs under the Unsplash licence. Credits are in static/img/photos/CREDITS.md
	// and static/img/cardstack/README.md.
	const disasters = [
		{ title: 'The Oven Was On', image: '/img/photos/food-bread.webp', accent: '#94422e' },
		{ title: 'Last Ferry, Wrong Island', image: '/img/cardstack/ocean-waves.webp', accent: '#1f5c70' },
		{ title: 'An Apple with an Alibi', image: '/img/photos/food-pie.webp', accent: '#5a3d4a' },
		{ title: 'The Bus Was Due at Four', image: '/img/photos/clock.webp', accent: '#355570' },
		{ title: 'I Only Bought One Fern', image: '/img/cardstack/forest-path.webp', accent: '#365542' },
		{ title: 'Do Not Microwave', image: '/img/photos/kettle.webp', accent: '#99421e' },
		{ title: 'A Brief Meeting with Pluto', image: '/img/cardstack/northern-lights.webp', accent: '#674f85' }
	];
</script>

<svelte:head>
	<title>Small Disasters · The Municipal Gallery</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="exhibition">
	<p>The Municipal Gallery</p>
	<h1>Small <em>Disasters</em></h1>
</div>
<InteractiveCards projects={disasters} scrollHeight="320vh" />

<style>
	.exhibition {
		position: absolute;
		top: 10svh;
		left: 0;
		width: 100%;
		text-align: center;
		pointer-events: none;
		z-index: 1;
		color: var(--fg-1);
	}
	p {
		margin: 0 0 0.75rem;
		font: 500 clamp(0.62rem, 1vw, 0.82rem) system-ui, sans-serif;
		letter-spacing: 0.25em;
		text-transform: uppercase;
	}
	h1 {
		margin: 0;
		font: 400 min(11vw, 9svh, 6rem)/1 Georgia, serif;
		letter-spacing: -0.055em;
	}
	@media (max-width: 480px) and (min-height: 680px) {
		.exhibition { top: 17svh; }
	}
	@media (max-height: 650px) {
		.exhibition { top: 5svh; }
	}
	@media (max-height: 400px) {
		p { display: none; }
	}
	@media (scripting: none) {
		.exhibition { position: static; padding-block: 2rem; }
	}
</style>
