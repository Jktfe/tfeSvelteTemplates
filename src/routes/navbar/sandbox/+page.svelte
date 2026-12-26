<!--
  The website of a very small village, shown inside a frame on /navbar.
  It's a page of its own, so the menu fills this page and not the demo around it.
  Each "page" is a # link, so that you never leave the village.
-->
<script lang="ts">
	import { page as route } from '$app/state';
	import { onMount } from 'svelte';
	import Navbar, { type NavItem } from '$lib/components/Navbar.svelte';

	const links: NavItem[] = [
		{ label: 'Shops (1)', href: '#shops' },
		{ label: 'Things to do (closed)', href: '#things-to-do' },
		{
			label: 'The goose',
			links: [
				{ label: 'Report a goose', href: '#report' },
				{ label: 'Sightings today (41)', href: '#sightings' },
				{ label: 'If the goose is behind you', href: '#behind-you' }
			]
		},
		{
			label: 'Parish council',
			links: [
				{ label: 'Members (1 goose)', href: '#council' },
				{ label: 'Minutes of the last meeting', href: '#minutes' },
				{ label: 'Bins', href: '#bins' }
			]
		}
	];

	/** What each page says, and where the goose is standing, from 0 (left) to 100 (right). */
	const pages: Record<string, { title: string; text: string; goose: number }> = {
		'#': { title: 'Welcome to Nether Wobbling', text: 'Population: 61, and a goose. Please don’t look at it.', goose: 85 },
		'#shops': { title: 'Shops', text: 'It sells string. It opens on Tuesday, from ten until the goose arrives.', goose: 60 },
		'#things-to-do': { title: 'Things to do', text: 'The bench is closed for the winter. The view is open, but you’ll have to stand.', goose: 30 },
		'#bins': { title: 'Bins', text: 'Green bins are on Monday. Brown bins are on Thursday. The black bin is where the goose lives.', goose: 75 },
		'#report': { title: 'Report a goose', text: 'Thank you. Your name and address have been passed on to the goose.', goose: 45 },
		'#sightings': { title: 'Sightings today', text: '41. It’s the same goose. It’s doing laps.', goose: 10 },
		'#behind-you': { title: 'If the goose is behind you', text: 'Keep walking. Don’t run. Drop the sandwich.', goose: 0 },
		'#council': { title: 'Members', text: 'Everybody else resigned after the pond meeting.', goose: 50 },
		'#minutes': { title: 'Minutes of the last meeting', text: 'Honk. Seconded. All in favour: honk.', goose: 95 }
	};

	let current = $state('#');
	let bell = $state('');
	const page = $derived(pages[current] ?? pages['#']);

	function changePage() {
		current = location.hash || '#';
		bell = '';
	}
	onMount(changePage);
</script>

<svelte:head>
	<title>{page.title} · Nether Wobbling</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onhashchange={changePage} />

{#snippet goose()}
	<svg class="goose" viewBox="0 0 64 60" role="img" aria-label="A goose, looking at you">
		<path class="legs" d="M27 47v10h5M35 46v11h5" />
		<path
			class="body"
			d="M4 31q12 0 24-2c7-1 10-4 10-10v-8c0-4 2-7 6-7s6 3 6 6c0 4-4 5-5 9-1 5 1 9 0 15-1 9-9 13-18 13C15 47 7 41 4 31Z"
		/>
		<path d="M14 35q12-4 23 2-5 6-13 5-6-1-10-7ZM20 37q6-1 11 2" />
		<path class="beak" d="M50 8l7 3-8 2" />
		<circle cx="45.5" cy="9" r="0.6" />
	</svg>
{/snippet}

<!-- The plain version lets the menu button disappear when all the links fit. -->
<Navbar name="Nether Wobbling" links={route.url.searchParams.has('plain') ? links.slice(0, 2) : links} {current} home="#">
	{#snippet logo()}<svg class="house" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24 24 9l18 15M11 20v20h26V20M20 40V28h8v12M32 15V9h4v9" /></svg>{/snippet}
	<button class="bell" type="button" onclick={() => (bell = 'Nobody came. The goose did.')}>Help</button>
</Navbar>

<div class="village">
	<h1>{page.title}</h1>
	<p>{page.text}</p>
	<p role="status">{bell}</p>
	<div class="field"><div class="walk" style:left="{page.goose}%">{@render goose()}</div></div>
	<p class="small">Nether Wobbling Parish Council accepts no responsibility for the goose. The goose accepts none either.</p>
</div>

<style>
	.village {
		max-width: 40rem;
		margin: 0 auto;
		padding: 2rem 1rem;
	}
	h1 {
		margin: 0 0 0.5rem;
		font: 400 1.75rem/1.2 Georgia, serif;
	}
	[role='status'] {
		min-height: 1.6em;
		font-weight: 700;
	}
	.bell {
		min-height: 44px;
		padding: 0 0.9rem;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.field {
		padding-right: 6rem; /* So the goose always fits. */
		border-bottom: 1.5px solid #a87b2d;
	}
	.walk {
		position: relative;
		width: 6rem;
	}
	.goose {
		display: block;
		width: 6rem;
	}
	.goose,
	.house {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.house {
		width: 1.75rem;
		stroke: #a87b2d;
		stroke-width: 2;
	}
	.legs,
	.beak {
		stroke: #a87b2d;
	}
	.small {
		margin-top: 1rem;
		font-size: 0.8rem;
	}
	@media (prefers-reduced-motion: no-preference) {
		.walk {
			transition: left 1s ease-in-out;
		}
	}
</style>
