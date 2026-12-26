<script lang="ts">
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import StaggeredMenu from '$lib/components/StaggeredMenu.svelte';

	const shell = catalogShellPropsForSlug('/staggeredmenu')!;

	// The links only change the part after the #, so you can click around
	// without leaving this page.
	const courses = [
		{ href: '#bread', label: 'Bread', photo: 'food-bread', alt: 'A seeded loaf, partly sliced', text: 'Baked at five this morning. The other end went at six.' },
		{ href: '#tomatoes', label: 'Tomatoes', photo: 'food-tomatoes', alt: 'Tomatoes on the vine', text: 'Strictly speaking, a pudding.' },
		{ href: '#soup', label: 'Soup', photo: 'food-soup', alt: 'A bowl of soup on a dark table, beside a loaf', text: 'Please don’t ask what kind. We’re waiting to hear.' },
		{ href: '#eggs', label: 'Eggs', photo: 'food-eggs', alt: 'Eggs in a bowl, and some that didn’t fit', text: 'Any style, as long as it’s boiled.' },
		{ href: '#pie', label: 'Pie', photo: 'food-pie', alt: 'A slice of apple pie on a plate', text: 'There’s one slice left. Act natural.' },
		{ href: '#tea', label: 'Tea', photo: 'food-tea', alt: 'A glass cup of black tea', text: 'Comes with everything. Also comes without asking.' }
	];
	const waiters = [
		{ name: 'The new one', staggerMs: 40 },
		{ name: 'The usual one', staggerMs: 150 },
		{ name: 'Here since 1974', staggerMs: 900 }
	];

	const course = $derived(courses.find((c) => c.href === page.url.hash) ?? courses[0]);
	const menu = $derived(courses.map(({ href, label }) => ({ href, label, active: href === course.href })));

	let waiter = $state.raw(waiters[1]);
	let asked = $state(0);
	function ask(chosen: (typeof waiters)[number]) {
		waiter = chosen;
		asked++; // Brings the menu again, even from the same waiter.
	}

	const sections = ['Front page', 'Weather', 'Gravy', 'Crossword'].map((label) => ({
		label,
		href: '#' + label.toLowerCase().replace(' ', '-')
	}));
	const section = $derived(sections.find((s) => s.href === page.url.hash) ?? sections[0]);

	let kitchenOpen = $state(true);
	const kitchen = [
		{ href: '#larder', label: 'What’s in the larder', icon: jar },
		{ href: '#shifts', label: 'Who’s in tomorrow', icon: clock },
		{ href: '#letters', label: 'Letters about the soup', icon: letter }
	];

	const codeExplanation =
		'Each time the menu opens, its links are put on the page again, so the animation starts again too. Every link has the same CSS animation. Each one waits a little longer than the one before. If somebody has asked for less motion, the links are simply there.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#snippet picture(d: string)}
	<svg viewBox="0 0 48 48" aria-hidden="true"><path {d} /></svg>
{/snippet}
{#snippet jar()}{@render picture('M15 8h18v6H15ZM17 14c-4 3-5 5-5 9v14a4 4 0 0 0 4 4h16a4 4 0 0 0 4-4V23c0-4-1-6-5-9M12 24h24M12 34h24')}{/snippet}
{#snippet clock()}{@render picture('M24 7a17 17 0 1 0 0 34 17 17 0 1 0 0-34M24 14v10l7 5')}{/snippet}
{#snippet letter()}{@render picture('M6 12h36v25H6ZM6 13l18 14 18-14')}{/snippet}

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'A11y', 'CSS animation', 'Zero-deps', 'Reduced motion']}
	{codeExplanation}
>
	{#snippet demo()}
		<div class="sm-demo">
			<section class="sm-card" data-theme="light">
				<div>
					<h4>The Slow Spoon</h4>
					{#key asked}
						<StaggeredMenu
							class="sm-courses"
							items={menu}
							orientation="vertical"
							staggerMs={waiter.staggerMs}
							durationMs={600}
							ariaLabel="Today’s menu"
						/>
					{/key}
				</div>
				<figure>
					<img src={asset(`/img/photos/${course.photo}.webp`)} alt={course.alt} />
					<figcaption aria-live="polite">{course.text}</figcaption>
				</figure>
				<div class="sm-waiters" role="group" aria-label="Choose a waiter">
					<p>Who’s bringing the menu?</p>
					{#each waiters as w (w.name)}
						<button type="button" aria-pressed={w === waiter} onclick={() => ask(w)}>{w.name}</button>
					{/each}
					<p><code>staggerMs: {waiter.staggerMs}</code></p>
				</div>
			</section>

			<section>
				<h4>Along the top of a page</h4>
				<p>The same links in a row. The one you’re on is underlined.</p>
				<div class="sm-paper">
					<strong>The Soup Times</strong>
					<StaggeredMenu
						class="sm-bar"
						items={sections.map((s) => ({ ...s, active: s === section }))}
						orientation="horizontal"
						ariaLabel="The Soup Times"
					/>
				</div>
			</section>

			<section>
				<h4>From a button, in your colours</h4>
				<p>Set a few <code>--staggered-menu-*</code> colours, and draw your own icons.</p>
				<div class="sm-kitchen" data-theme="dark">
					<button
						type="button"
						aria-expanded={kitchenOpen}
						aria-controls="kitchen-menu"
						onclick={() => (kitchenOpen = !kitchenOpen)}
					>
						{kitchenOpen ? 'Close the kitchen door' : 'Look in the kitchen'}
					</button>
					<StaggeredMenu
						id="kitchen-menu"
						items={kitchen.map((k) => ({ ...k, active: k.href === page.url.hash }))}
						bind:isOpen={kitchenOpen}
						orientation="vertical"
						staggerMs={90}
						ariaLabel="Kitchen"
					/>
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><code>items</code></td>
					<td><code>MenuItem[]</code></td>
					<td>required</td>
					<td>Links to render: <code>{'{ href, label, icon?, active? }'}</code>. <code>href</code> must be unique. An <code>icon</code> is text, or a snippet that draws your own.</td>
				</tr>
				<tr>
					<td><code>isOpen</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Bindable. Unmounts the list when false; reopening replays the cascade.</td>
				</tr>
				<tr>
					<td><code>staggerMs</code></td>
					<td><code>number</code></td>
					<td><code>50</code></td>
					<td>Delay between consecutive items (ms). Negative values clamp to 0.</td>
				</tr>
				<tr>
					<td><code>durationMs</code></td>
					<td><code>number</code></td>
					<td><code>300</code></td>
					<td>Length of each item's entrance (ms).</td>
				</tr>
				<tr>
					<td><code>orientation</code></td>
					<td><code>'auto' | 'horizontal' | 'vertical'</code></td>
					<td><code>'auto'</code></td>
					<td>Layout. <code>auto</code> is a row above 768px and a stack below.</td>
				</tr>
				<tr>
					<td><code>ariaLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Main navigation'</code></td>
					<td>Accessible name for the <code>&lt;nav&gt;</code> landmark.</td>
				</tr>
				<tr>
					<td><code>id</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>Set on the <code>&lt;nav&gt;</code> so a toggle can point at it with <code>aria-controls</code>.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sm-demo { display: grid; gap: 3.5rem; }
	section { min-width: 0; }
	h4 { margin: 0 0 0.35rem; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	section > p { margin: 0 0 1rem; color: var(--fg-2); font-size: 0.9rem; }

	/* The menu, printed on paper whatever colour the page is. */
	.sm-card {
		--staggered-menu-fg: #10151f;
		--staggered-menu-accent: #8a6a1c;
		--staggered-menu-accent-2: #a87b2d;
		--staggered-menu-hover-bg: #a87b2d1f;
		display: grid;
		gap: 1.5rem clamp(1.5rem, 5vw, 3rem);
		padding: clamp(1.25rem, 5vw, 3rem);
		border-radius: var(--r-2);
		background: #fbf7ee;
		color: #10151f;
		font-family: Georgia, serif;
	}
	.sm-card h4 { margin-bottom: 1rem; }
	.sm-card :global(.sm-courses .menu-link) { padding: 0.7rem 0.5rem; font-size: 1.3rem; font-weight: 400; }
	.sm-card :global(.sm-courses .menu-link::after) { left: 0.5rem; }
	.sm-card :global(.sm-courses .menu-list) { gap: 0.25rem; }

	@media (min-width: 700px) {
		.sm-card { grid-template-columns: 1fr 1fr; }
	}

	figure { margin: 0; }
	img { display: block; width: 100%; aspect-ratio: 5 / 4; object-fit: cover; }
	figcaption { min-height: 3em; margin-top: 0.75rem; font-style: italic; line-height: 1.5; text-wrap: balance; }

	.sm-waiters { display: flex; flex-wrap: wrap; grid-column: 1 / -1; align-items: center; gap: 0.6rem; padding-top: 1.5rem; border-top: 1px solid #a87b2d59; }
	.sm-waiters p { margin: 0 0.5rem 0 0; }
	button { min-height: 44px; padding: 0.5rem 1.1rem; border: 1px solid currentColor; border-radius: 99px; background: none; color: inherit; font: inherit; cursor: pointer; }
	button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
	.sm-waiters [aria-pressed='true'] { background: #10151f; color: #fbf7ee; }

	.sm-paper { padding: 1.25rem; border-block: 3px double currentColor; }
	.sm-paper strong { display: block; margin-bottom: 0.5rem; font: 400 clamp(1.75rem, 7vw, 2.75rem) / 1.1 Georgia, serif; text-align: center; }
	.sm-paper :global(.sm-bar .menu-list) { justify-content: center; gap: 0.25rem; }

	.sm-kitchen {
		--staggered-menu-fg: #f4f1ea;
		--staggered-menu-accent: #d9b45b;
		--staggered-menu-accent-2: #d9b45b;
		--staggered-menu-hover-bg: #d9b45b1f;
		min-height: 18rem;
		padding: clamp(1.25rem, 5vw, 2rem);
		border-radius: var(--r-2);
		background: #10151f;
		color: #f4f1ea;
	}
	.sm-kitchen button { margin-bottom: 1rem; }
	svg { display: block; width: 1.75rem; fill: none; stroke: #d9b45b; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
