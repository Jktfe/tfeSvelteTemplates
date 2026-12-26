<!-- The OneByOne demo: a night train, and a menu that keeps running out of things. -->
<script lang="ts">
	import { asset } from '$app/paths';
	import OneByOne from '$lib/components/OneByOne.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/onebyone')!;

	const courses = [
		['Soup', 'of the day before'],
		['Bread', 'while you wait for the soup'],
		['Fish', 'it was this big'],
		['Pudding', 'there is always room'],
		['The bill', 'sorry']
	];

	// Changing a key draws that part again, so it plays again.
	let train = $state(0);
	let menu = $state(0);
</script>

<svelte:head>
	<title>OneByOne — TFE / Svelte Templates</title>
	<meta name="description" content="Things come into focus one after another as the page opens. For the top of a page. All CSS." />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Entrance', 'CSS only', 'Zero dependencies']}
	codeExplanation="Everything inside has the same short animation, and each one waits a little longer than the one before. CSS counts whose turn it is."
>
	{#snippet demo()}
		<div class="obo">
			<section>
				<div class="train" style:background-image="url({asset('/img/cardstack/northern-lights.webp')})">
					{#key train}
						<OneByOne gap={0.35}>
							<p class="time">23:52, platform 2</p>
							<h3>The night train north</h3>
							<p class="line">Bring a coat, and somebody to wake you up.</p>
							<p class="line small">Calling at places you can’t see, because it’s dark.</p>
						</OneByOne>
					{/key}
				</div>
				<button type="button" onclick={() => train++}>Play the train again</button>
			</section>

			<section>
				<div class="menu">
					{#key menu}
						<OneByOne>
							<h3>Tonight</h3>
							{#each courses as [course, words] (course)}
								<p class="course"><strong>{course}</strong> <span>{words}</span></p>
							{/each}
						</OneByOne>
					{/key}
				</div>
				<button type="button" onclick={() => menu++}>Play the menu again</button>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>required</td><td>The things to bring in. Each one directly inside gets its own turn.</td></tr>
				<tr><td><code>gap</code></td><td><code>number</code></td><td><code>0.18</code></td><td>Seconds between one thing starting and the next.</td></tr>
				<tr><td><code>delay</code></td><td><code>number</code></td><td><code>0</code></td><td>Seconds to wait before the first.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.obo {
		display: grid;
		gap: 2.5rem;
	}

	h3,
	p {
		margin: 0;
	}

	.train {
		display: grid;
		align-items: end;
		box-sizing: border-box;
		min-height: 30rem;
		padding: clamp(1.25rem, 5vw, 3rem);
		border-radius: var(--r-2);
		background: #10151f center / cover;
		/* Dark enough under the words, wherever the photograph is bright. */
		box-shadow: inset 0 -22rem 12rem -8rem rgb(8 11 18 / 0.9);
		color: #f4f1ea;
	}

	.train h3 {
		margin: 0.5rem 0 1rem;
		font: 400 clamp(2.25rem, 8vw, 4.5rem) / 1.02 Georgia, serif;
		letter-spacing: -0.02em;
		text-transform: none;
	}

	.time {
		color: #d9b45b;
		font: 0.9rem var(--font-mono);
		letter-spacing: 0.08em;
	}

	.line {
		font-size: 1.15rem;
	}

	.small {
		margin-top: 0.35rem;
		font-size: 1rem;
	}

	/* A card on a table, in the same paper by day and by night. */
	.menu {
		max-width: 26rem;
		margin: 0 auto;
		padding: clamp(1.5rem, 6vw, 3rem);
		border: 1px solid #d8cfbd;
		outline: 1px solid #d8cfbd;
		outline-offset: -0.75rem;
		background: #fbf7ee;
		color: #10151f;
		font-family: Georgia, serif;
		text-align: center;
	}

	.menu h3 {
		margin-bottom: 1.5rem;
		font: italic 400 2.25rem / 1.1 Georgia, serif;
		text-transform: none;
	}

	.course {
		padding: 0.6rem 0;
	}

	.course strong {
		display: block;
		font-size: 1.35rem;
		font-weight: 400;
	}

	.course span {
		color: #6b5a34;
		font-style: italic;
	}

	button {
		min-height: 2.75rem;
		margin-top: 1rem;
		padding: 0.5rem 1.1rem;
		border: 1px solid;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid;
		outline-offset: 2px;
	}
</style>
