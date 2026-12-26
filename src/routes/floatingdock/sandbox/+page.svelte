<script lang="ts">
	import { page } from '$app/state';
	import FloatingDock from '$lib/components/FloatingDock.svelte';

	// The lines of each picture, on a 48 by 48 square.
	const lines = {
		keys: 'M16 10a8 8 0 1 0 0 16 8 8 0 1 0 0-16M22 23l17 16M33 33l4-4M28 29l4-4',
		hats: 'M15 34V10h18v24M6 34c6 5 30 5 36 0M15 28h18',
		pets: 'M8 32c0-21 28-21 28 0ZM36 28c2-6 8-5 8-1s-4 5-8 5M22 17l-6 7 3 8M22 17l6 7-3 8M14 34a3 3 0 1 0 0 6 3 3 0 1 0 0-6M30 34a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
		music: 'M6 21v6M6 24h26M32 24c5 0 8-4 10-9v18c-2-5-5-9-10-9M13 24v8h12v-8M16 24v-7M19 24v-7M22 24v-7',
		boats: 'M7 33h34l-5 8H12ZM24 33V6M24 8c9 5 13 12 14 20H24M20 12 10 28h10',
		moon: 'M24 8a16 16 0 1 0 0 32 16 16 0 1 0 0-32M18 17a3 3 0 1 0 0 6 3 3 0 1 0 0-6M30 25a4 4 0 1 0 0 8 4 4 0 1 0 0-8M28 15v.1M17 31v.1'
	};

	const items = [
		{
			id: 'keys',
			title: 'Keys',
			icon: keys,
			found: 'One small brass key',
			where: 'Inside a locked toolbox.',
			proof: 'Please bring the toolbox. Dad has already tried a spoon.'
		},
		{
			id: 'hats',
			title: 'Hats',
			icon: hats,
			found: 'A very tall hat',
			where: 'Under seat 14 on the number 6 bus.',
			proof: 'Where did the rabbit go? We have a separate form for that.'
		},
		{
			id: 'pets',
			title: 'Pets',
			icon: pets,
			found: 'A tortoise on wheels',
			where: 'Overtaking a cyclist on the ring road.',
			proof: 'Tell us his top speed. He won’t let us near the brakes.'
		},
		{
			id: 'music',
			title: 'Music',
			icon: music,
			found: 'Half a brass band',
			where: 'Still marching round the bandstand.',
			proof: 'Bring the conductor. They’ve been on the same eight bars since Tuesday.'
		},
		{
			id: 'boats',
			title: 'Boats',
			icon: boats,
			found: 'A fully rigged schooner',
			where: 'On the third floor of the library.',
			proof: 'Please explain how you got it up the stairs. We need it downstairs.'
		},
		{
			id: 'moon',
			title: 'Moon',
			icon: moon,
			found: 'The moon',
			where: 'In a bucket of water behind the station.',
			proof: 'Collect after dark. Bring a lid.'
		}
	].map((item) => ({ ...item, href: '?desk=' + item.id }));

	const desk = $derived(
		items.find((item) => item.id === page.url.searchParams.get('desk')) ?? items[0]
	);
</script>

<svelte:head>
	<title>{desk.title} · Lost Property Office</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet picture(d: string)}
	<svg viewBox="0 0 48 48" aria-hidden="true"><path {d} /></svg>
{/snippet}
{#snippet keys()}{@render picture(lines.keys)}{/snippet}
{#snippet hats()}{@render picture(lines.hats)}{/snippet}
{#snippet pets()}{@render picture(lines.pets)}{/snippet}
{#snippet music()}{@render picture(lines.music)}{/snippet}
{#snippet boats()}{@render picture(lines.boats)}{/snippet}
{#snippet moon()}{@render picture(lines.moon)}{/snippet}

<article>
	<header>Lost Property Office</header>
	<h1>{desk.title} desk</h1>
	<section>
		{@render desk.icon()}
		<p>Found</p>
		<h2>{desk.found}</h2>
		{desk.where}
		<p>To claim</p>
		{desk.proof}
	</section>
</article>
<FloatingDock {items} activeHref={desk.href} />

<style>
	article {
		max-width: 32rem;
		margin: 0 auto calc(9rem + env(safe-area-inset-bottom));
		padding: 1.25rem;
		color: var(--fg-1);
		line-height: 1.5;
	}
	header,
	h1,
	h2 {
		font-family: Georgia, serif;
	}
	h1,
	h2 {
		margin: 0.25rem 0 1rem;
		font-weight: 400;
		font-size: 2rem;
		line-height: 1.15;
		text-transform: none;
	}
	h2 {
		margin-bottom: 0.5rem;
		font-size: 1.5rem;
	}
	/* A brown paper label, with a hole for the string. */
	section {
		position: relative;
		padding: 1.25rem 1.25rem 1.25rem 4rem;
		border-radius: 1.5rem 0.25rem 0.25rem 1.5rem;
		background: radial-gradient(circle at 1.9rem 50%, var(--surface) 0.5rem, #a87b2d 0.55rem 0.8rem, #fbf7ee 0.85rem);
		box-shadow: 0 0.25rem 1rem #0002;
		color: #10151f;
	}
	p {
		margin: 0 0 0.25rem;
		color: #8a6a1c;
		font-size: 0.9rem;
	}
	p:last-of-type {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px dashed #a87b2d;
	}
	svg {
		display: block;
		width: 1.75rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	section svg {
		width: 6.5rem;
		margin-bottom: 0.75rem;
		stroke-width: 0.9;
	}
</style>
