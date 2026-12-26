<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Marquee from '$lib/components/Marquee.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const shell = catalogShellPropsForSlug('/marquee')!;
	const studios = ['Northstar', 'Open Field', 'Monograph', 'Fieldwork', 'Good Form'];
	const dates = ['06 FEB · Publish the brief', '19 FEB · Open submissions', '03 MAR · Share the shortlist'];
	const photos = [
		{ file: 'mountain-vista', caption: 'Mountain, early', alt: 'Mountains above the clouds at sunrise', shape: '3 / 2' },
		{ file: 'forest-path', caption: 'Forest, lost in', alt: 'A path through tall trees', shape: '4 / 5' },
		{ file: 'ocean-waves', caption: 'Sea, cold', alt: 'A wave breaking on a beach, from above', shape: '1 / 1' },
		{ file: 'desert-dunes', caption: 'Desert, no shop', alt: 'Red rock towers in a desert', shape: '16 / 9' },
		{ file: 'city-lights', caption: 'City, awake', alt: 'Skyscrapers across the water at dusk', shape: '4 / 5' },
		{ file: 'northern-lights', caption: 'Sky, showing off', alt: 'Green and purple lights in the night sky', shape: '3 / 2' }
	];

	// A little line drawing for each studio: a star, a ring, a diamond, a spark and a wave.
	const marks = [
		'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
		'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
		'M12 3l8 9-8 9-8-9z',
		'M12 4v16M5 8l14 8M19 8L5 16',
		'M3 9c3-4 6-4 9 0s6 4 9 0M3 16c3-4 6-4 9 0s6 4 9 0'
	];
</script>

<svelte:head>
	<title>Marquee — TFE / Svelte Templates</title>
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS', 'Drag', 'Reduced motion']}
	codeExplanation="Each copy travels one copy-width using CSS. The pixels match at the seam, so nobody sees it start again. Dragging winds that same animation on or back."
>
	{#snippet demo()}
		<section class="studio">
			<p class="eyebrow">A small network of independent makers</p>
			<h3>Good work travels.</h3>
			<Marquee label="Partner studios" duration={24}>
				{#each studios as name, index (name)}
					<div class="wordmark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={marks[index]} /></svg>{name}</div>
				{/each}
			</Marquee>
		</section>

		<section class="variant">
			<h3>In their words</h3>
			<p>A slower reverse loop gives each quote time to read.</p>
			<Marquee duration={60} reverse label="Testimonials">
				{#each data.staticTestimonials as testimonial, index (testimonial.id ?? `fixture-${index}`)}
					<figure class="quote">
						<blockquote>“{testimonial.quote}”</blockquote>
						<figcaption>{testimonial.name} · {testimonial.company}</figcaption>
					</figure>
				{/each}
			</Marquee>
		</section>

		<section class="film">
			<p class="eyebrow">Contact sheet, roll 1</p>
			<h3>A long way to go for a photo</h3>
			<p>Pull it along, or give it a fling.</p>
			<Marquee label="Holiday photos" draggable duration={50}>
				{#each photos as { file, caption, alt, shape }, i (file)}
					<figure>
						<img src={asset(`/img/cardstack/${file}.webp`)} {alt} style:aspect-ratio={shape} />
						<figcaption><span>{i + 1}</span> {caption}</figcaption>
					</figure>
				{/each}
			</Marquee>
		</section>

		<section class="variant dates">
			<h3>From the calendar</h3>
			<p>It can go down instead, or up. You can pull this one too.</p>
			<Marquee vertical reverse draggable duration={20} label="Calendar dates">
				{#each dates as date (date)}<div class="date">{date}</div>{/each}
			</Marquee>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
			<tbody>
				<tr><td><code>children</code></td><td>Snippet</td><td>—</td><td>Presentational items to loop. Avoid element IDs.</td></tr>
				<tr><td><code>duration</code></td><td>number</td><td>40</td><td>Seconds to pass one copy.</td></tr>
				<tr><td><code>reverse</code></td><td>boolean</td><td>false</td><td>Reverse the direction.</td></tr>
				<tr><td><code>vertical</code></td><td>boolean</td><td>false</td><td>Loop vertically instead of horizontally.</td></tr>
				<tr><td><code>draggable</code></td><td>boolean</td><td>false</td><td>Let people pull the row along, or fling it.</td></tr>
				<tr><td><code>repeat</code></td><td>number</td><td>4</td><td>Requested minimum number of copies; more appear if needed.</td></tr>
				<tr><td><code>pauseOnHover</code></td><td>boolean</td><td>true</td><td>Pause when a mouse hovers the rail.</td></tr>
				<tr><td><code>label</code></td><td>string</td><td>Scrolling content</td><td>Accessible name for the rail.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.studio {
		padding: clamp(.85rem, 3vw, 1.8rem) .8rem .65rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		text-align: center;
	}

	.eyebrow {
		margin: 0 0 .45rem;
		font: 600 .68rem / 1.4 var(--font-mono);
		letter-spacing: .12em;
		text-transform: uppercase;
		color: var(--fg-2);
	}

	h3 { margin: 0 0 .35rem; color: var(--fg-1); font: 700 1.3rem / 1.15 Georgia, serif; }
	.studio h3 { margin-bottom: 1.15rem; font-size: clamp(1.7rem, 5vw, 3.2rem); }
	.wordmark { padding: .55rem .9rem; white-space: nowrap; font: 700 1.1rem Georgia, serif; }
	.wordmark { display: flex; align-items: center; gap: .5em; }
	.wordmark svg { inline-size: 1.25em; fill: none; stroke: #b4863c; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	.variant { margin-block-start: 1.7rem; }
	.variant p { margin: 0 0 .85rem; color: var(--fg-2); font-size: .88rem; }
	.quote {
		box-sizing: border-box;
		inline-size: clamp(10rem, 54vw, 18rem);
		margin: 0;
		padding: .8rem;
		border-inline-start: 2px solid var(--border);
	}
	.quote blockquote { margin: 0; font: 1rem / 1.45 Georgia, serif; color: var(--fg-1); }
	.quote figcaption { margin-top: .55rem; font: .7rem var(--font-mono); color: var(--fg-2); }
	.film {
		margin-block-start: 1.7rem;
		padding: 1.6rem 0 .9rem;
		border-radius: var(--r-2);
		background: #14110f;
		color: #f5f1ea;
		text-align: center;
	}
	.film h3 { margin-inline: 1rem; color: inherit; font-size: clamp(1.7rem, 5vw, 2.8rem); }
	.film p { margin: 0 1rem 1.2rem; color: #c9c0b4; font-size: .88rem; }
	.film .eyebrow { margin-block-end: .45rem; color: #e0b27a; font-size: .68rem; }
	.film figure { margin: 0; text-align: start; }
	.film img { display: block; height: 13rem; max-width: none; object-fit: cover; }
	.film figcaption { padding-block: .5rem .2rem; color: #c9c0b4; font: .7rem var(--font-mono); }
	.film figcaption span { margin-inline-end: .4em; color: #e0b27a; }

	.dates { --marquee-height: 7rem; }
	.date { padding: .35rem .15rem; font: .82rem var(--font-mono); color: var(--fg-1); }
</style>
