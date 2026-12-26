<!-- The EmptyState demo: a gallery with nothing on the wall, three other missing things, and a shed to search. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import EmptyState from '$lib/components/EmptyState.svelte';

	const shell = catalogShellPropsForSlug('/emptystate')!;

	const pictures = [
		{ file: 'goose', alt: 'A white goose, looking straight at you', title: 'Goose, With Questions' },
		{ file: 'kettle', alt: 'An old tin kettle on a dark shelf', title: 'Kettle, Being Watched' },
		{ file: 'sheep', alt: 'A sheep with a bit of grass on its lip', title: 'Critic, After Lunch' }
	];
	let hung = $state(0); // How many have been up so far.
	let showing = $state(false);
	const picture = $derived(pictures[(hung + pictures.length - 1) % pictures.length]);

	/** Each button goes away when it's pressed, so take the keyboard to whatever comes next. */
	async function goTo(selector: string) {
		await tick();
		document.querySelector<HTMLElement>(selector)?.focus();
	}
	function hang(up: boolean) {
		if (up) hung++;
		showing = up;
		goTo('.es-wall button');
	}
	function clear() {
		searchTerm = '';
		goTo('.es-input');
	}

	const shed = ['One flowerpot', 'The other flowerpot', 'A deckchair that bites', 'Paint, dried up', 'Half a kite', 'A lawnmower, resting', 'Somebody else’s ladder'];
	let searchTerm = $state('');
	const found = $derived(shed.filter((thing) => thing.toLowerCase().includes(searchTerm.trim().toLowerCase())));
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Snippets', 'A11y', 'Zero deps']}
	codeExplanation="Your page decides when there's nothing to show, and puts an EmptyState there instead. You give it a title, write a sentence between its tags, and pass in a drawing and a button if you'd like them. It has no colours of its own, so it fits whatever page it's on. It has role='status', which asks screen readers to read it out when it appears."
>
	{#snippet demo()}
		<div class="es-stack">
			<section class="es-wall">
				{#if showing}
					<figure>
						<img src={asset(`/img/photos/${picture.file}.webp`)} alt={picture.alt} width="1000" height="667" />
						<figcaption>{picture.title}</figcaption>
					</figure>
					<button class="es-cta" onclick={() => hang(false)}>Take it down</button>
				{:else}
					<EmptyState title="The gallery is empty" plain>
						{#snippet icon()}
							<svg viewBox="0 0 64 64" width="96" height="96"><path d="M32 4l-14 12M32 4l14 12" /><rect x="6" y="16" width="52" height="42" /><rect x="12" y="22" width="40" height="30" /></svg>
						{/snippet}
						The paintings went out for lunch, and that was in March.
						{#snippet action()}
							<button class="es-cta" onclick={() => hang(true)}>Hang a picture</button>
						{/snippet}
					</EmptyState>
				{/if}
			</section>

			<div class="es-grid">
				<EmptyState title="No biscuits">
					{#snippet icon()}
						<svg viewBox="0 0 48 48" width="56" height="56"><ellipse cx="24" cy="14" rx="16" ry="5" /><path d="M8 14v22c0 3 7 5 16 5s16-2 16-5V14" /><path d="M10 7l27-4" /></svg>
					{/snippet}
					There were four this morning. You get the dashed line unless you ask for it plain.
				</EmptyState>
				<div class="es-card">
					<EmptyState title="No letters" plain>
						{#snippet icon()}
							<svg viewBox="0 0 48 48" width="56" height="56"><rect x="5" y="11" width="38" height="27" /><path d="M5 11l19 15 19-15" /></svg>
						{/snippet}
						No bills either, so it isn’t all bad. This one’s <code>plain</code>, in a card of its own.
					</EmptyState>
				</div>
				<EmptyState title="No plans" plain>
					{#snippet icon()}
						<svg viewBox="0 0 48 48" width="56" height="56"><rect x="7" y="9" width="34" height="32" /><path d="M7 18h34M16 5v8M32 5v8" /></svg>
					{/snippet}
					Lovely, isn’t it? This one’s <code>plain</code> too, with nothing round it.
				</EmptyState>
			</div>

			<section class="es-search">
				<label for="es-shed">What are you looking for in the shed?</label>
				<input id="es-shed" type="text" bind:value={searchTerm} placeholder="Try “spider”" class="es-input" />
				{#if found.length}
					<ul role="list">
						{#each found as thing (thing)}<li>{thing}</li>{/each}
					</ul>
				{:else}
					<EmptyState title="Not in this shed" plain>
						{#snippet icon()}
							<svg viewBox="0 0 48 48" width="40" height="40"><circle cx="21" cy="21" r="13" /><path d="M31 31l11 11" /></svg>
						{/snippet}
						We looked behind the lawnmower, and there’s no <strong>“{searchTerm.trim()}”</strong>.
						{#snippet action()}
							<button class="es-link" onclick={clear}>Clear search</button>
						{/snippet}
					</EmptyState>
				{/if}
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>title</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>What’s missing, in a few words.</td>
				</tr>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>A sentence or two, written between the tags.</td>
				</tr>
				<tr>
					<td><code>icon</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>A small drawing or picture. Screen readers skip it.</td>
				</tr>
				<tr>
					<td><code>action</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>A button or a link that helps.</td>
				</tr>
				<tr>
					<td><code>plain</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Takes the dashed line away.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.es-stack {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	/* Fine lines, in whatever colour the icon is. */
	svg {
		fill: none;
		stroke: #a87b2d;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:global([data-theme='dark']) :is(.es-grid, .es-search) svg {
		stroke: #d9b45b;
	}

	/* A plain gallery wall, the same by day and by night. */
	.es-wall {
		display: grid;
		place-items: center;
		align-content: center;
		gap: 1.25rem;
		min-height: 34rem;
		padding: 1.5rem 1.5rem 7.5rem; /* It all hangs on the wall, above the floor. */
		box-sizing: border-box;
		background: linear-gradient(to top, #e6dfd0 5rem, #d1c7b2 5rem 5.2rem, #f3efe6 5.2rem) #f3efe6;
		color: #10151f;
	}
	.es-wall :global(.tfe-empty-title) {
		font: 400 clamp(1.75rem, 6vw, 2.5rem) / 1.15 Georgia, serif;
	}
	.es-card {
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}
	figure {
		margin: 0;
		text-align: center;
	}
	figure img {
		display: block;
		box-sizing: border-box;
		width: min(24rem, 100%);
		aspect-ratio: 3 / 2;
		height: auto;
		object-fit: cover;
		margin: 0 auto;
		border: 0.6rem solid #10151f;
		outline: 1px solid #a87b2d;
		outline-offset: -0.6rem;
		box-shadow: 0 1rem 1.5rem rgb(16 21 31 / 0.25);
	}
	figcaption {
		margin-top: 1rem;
		font: italic 1.1rem Georgia, serif;
	}

	.es-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr));
		gap: 1rem;
	}

	.es-search {
		display: grid;
		gap: 0.75rem;
	}
	.es-search ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.es-search li {
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--border);
	}
	.es-input {
		box-sizing: border-box;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: 1rem var(--font-sans);
	}
	.es-cta {
		min-height: 2.75rem;
		padding: 0.5rem 1.25rem;
		border: 0;
		border-radius: var(--r-2);
		background: #10151f;
		color: #f4f1ea;
		font: 600 1rem var(--font-sans);
		cursor: pointer;
	}
	.es-link {
		min-height: 2.75rem;
		border: 0;
		background: transparent;
		color: inherit;
		font: 500 1rem var(--font-sans);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	:is(.es-input, .es-cta, .es-link):focus-visible {
		outline: 3px solid #a87b2d;
		outline-offset: 2px;
	}
</style>
