<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import Lightbox, { type LightboxItem } from '$lib/components/Lightbox.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/lightbox')!;

	const photo = (id: string, title: string, alt: string, caption: string): LightboxItem => ({
		id,
		title,
		alt,
		caption,
		src: `/img/lightbox/${id}.webp`,
		small: `/img/lightbox/${id}-small.webp`
	});

	const holiday = [
		photo(
			'mountain',
			'Mountain vista',
			'Mountain peaks above a sea of cloud. On a rock at the front stands one small pigeon.',
			'Day one. What a view! There’s even a pigeon.'
		),
		photo(
			'forest',
			'Forest path',
			'A path leading through tall trees. A pigeon stands in the middle of it, waiting.',
			'Day two. Another pigeon. They all look the same, don’t they?'
		),
		photo(
			'lights',
			'Northern lights',
			'Green and purple lights over an empty field of snow. It isn’t empty. There’s a pigeon.',
			'Day three. We drove for nine hours. It was already here.'
		),
		photo(
			'rocks',
			'Red rocks',
			'Towers of red rock in a desert. On top of the middle one is a pigeon, in a small brown hat.',
			'Day four. That’s my hat.'
		),
		photo(
			'city',
			'City skyline',
			'Skyscrapers at dusk. On the round roof at the left stands a pigeon, beside a red suitcase.',
			'Day five. Home at last. It has brought luggage.'
		)
	];

	const waves: LightboxItem = {
		id: 'ocean-waves',
		title: 'Ocean waves',
		src: '/img/cardstack/ocean-waves.webp',
		alt: 'White waves meeting pale sand, seen from above',
		caption: 'No pigeon. We checked twice.'
	};

	const film: LightboxItem[] = [
		{
			id: 'film',
			title: 'Slow zoom',
			type: 'video',
			src: '/img/lightbox/slow-zoom.mp4',
			small: '/img/cardstack/ocean-waves.webp',
			alt: 'A slow zoom into waves meeting a beach',
			caption: 'A silent five-second clip.'
		},
		waves
	];
</script>

<svelte:head>
	<title>{shell.item.name} - TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Gallery', 'Video', 'Native dialog', 'View Transitions']}
	codeExplanation="The browser does the hard parts. A native dialog keeps the keyboard inside the viewer, a View Transition grows the small picture into the big one, and CSS scroll snapping stops each swipe on a picture. Pinching is the browser’s own zoom. Browsers without View Transitions open the viewer straight away."
>
	{#snippet demo()}
		<div class="lb-demo">
			<section>
				<h4>Our holiday</h4>
				<p>There’s a pigeon in every one. Open a photo and pinch to find it, or zoom in with your browser.</p>
				<Lightbox items={holiday} />
			</section>
			<section>
				<h4>A video and a picture together</h4>
				<p>Moving on to the next one pauses the video.</p>
				<Lightbox items={film} />
			</section>
			<section>
				<h4>Just one picture</h4>
				<p>With nothing to move to, the previous and next buttons are left out.</p>
				<Lightbox items={[waves]} />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>LightboxItem[]</code></td><td>required</td><td>Pictures and videos, each with <code>id</code>, <code>title</code>, <code>src</code> and <code>alt</code>. Add <code>caption</code> if you like. <code>small</code> is a smaller copy for the gallery, so pages with many photos load faster. For a video, set <code>type: 'video'</code>, plus <code>captions</code> if you have them.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.lb-demo {
		display: grid;
		gap: 2.5rem;
	}
	h4,
	p {
		margin: 0 0 0.5rem;
	}
</style>
