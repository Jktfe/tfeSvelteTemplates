<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import WordDrop from '$lib/components/WordDrop.svelte';

	const shell = catalogShellPropsForSlug('/worddrop')!;

	const excuses = [
		'That was your favourite mug',
		'The vase had it coming',
		'Mugs can’t fly. I checked',
		'Gravity still works',
		'It was like that when I got here'
	];
	let knocked = $state(0);

	let text = $state('Mind the step');
	let letters = $state(true);
	let delay = $state(0);
	let again = $state(0);

	const codeExplanation =
		'Every word has the same short CSS animation: it starts a little above its place, leaning over and see-through, and lands. Each one sets off slightly later than the word before. A long headline shares out the same stretch of time, so it never takes much longer than a short one. No script does any moving.';
</script>

<svelte:head>
	<title>WordDrop — TFE / Svelte Templates</title>
	<meta name="description" content="A headline whose words drop into place, one after another." />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Text', 'Zero deps']} {codeExplanation}>
	{#snippet demo()}
		<div class="wd">
			<section class="wd-room">
				<div class="wd-shelf">
					<img src={asset('/img/photos/books.webp')} alt="" />
					<button type="button" aria-label="Let the cat knock something off" onclick={() => (knocked += 1)}><img src={asset('/img/photos/cat.webp')} alt="" /></button>
					<img src={asset('/img/photos/mug.webp')} alt="" />
				</div>
				<h3><WordDrop text={excuses[knocked % excuses.length]} /></h3>
				<p>Press the cat. It won’t stop at one.</p>
			</section>

			<section>
				<h3 class="wd-title">Drop something of your own</h3>
				<p class="wd-own">
					{#key again}<WordDrop {text} {letters} {delay} />{/key}
				</p>
				<div class="wd-controls">
					<label>Words <input type="text" maxlength="120" bind:value={text} /></label>
					<label>Wait first: {delay}ms <input type="range" min="0" max="2000" step="250" bind:value={delay} /></label>
					<label class="wd-tick"><input type="checkbox" bind:checked={letters} /> Letter by letter</label>
					<button type="button" onclick={() => (again += 1)}>Drop it again</button>
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The words to drop. If they change, the new ones drop in too.</td></tr>
				<tr><td><code>letters</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Drops them letter by letter.</td></tr>
				<tr><td><code>delay</code></td><td><code>number</code></td><td><code>0</code></td><td>How long to wait before the first one, in milliseconds.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.wd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	.wd-room {
		padding: 2rem 1rem;
		border-radius: 0.75rem;
		background: #fbf7ee;
		color: #10151f;
		text-align: center;
	}

	.wd-shelf {
		display: flex;
		align-items: end;
		justify-content: center;
		gap: min(1rem, 2vw);
		max-width: 24rem;
		margin: 0 auto 2.5rem;
		border-bottom: 0.375rem solid #a87b2d;
	}

	.wd-shelf > img,
	.wd-shelf button img {
		display: block;
		width: min(5rem, 20vw);
		aspect-ratio: 4 / 5;
		object-fit: cover;
	}

	.wd-shelf button {
		flex: none;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.wd-shelf button img {
		width: min(7rem, 30vw);
	}

	/* The headline always has room for two lines, so the page doesn't jump about. */
	.wd-room h3 {
		display: grid;
		align-content: center;
		min-height: 2.3em;
		margin: 0;
		color: inherit;
		font-family: Georgia, serif;
		font-size: clamp(2rem, 8vw, 4rem);
		font-weight: 400;
		text-transform: none;
		line-height: 1.1;
		text-wrap: balance;
	}

	.wd-room p {
		margin: 1rem 0 0;
		color: inherit;
	}

	.wd-title {
		margin: 0 0 0.75rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.wd-own {
		min-height: 2.4em;
		margin: 0 0 1.5rem;
		color: var(--fg-1);
		font-size: clamp(1.75rem, 7vw, 3rem);
		font-weight: 800;
		line-height: 1.2;
	}

	.wd-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 1rem 1.5rem;
	}

	label {
		display: grid;
		gap: 0.375rem;
		color: var(--fg-2);
		font-size: 0.875rem;
	}

	.wd-tick {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
	}

	input[type='text'],
	.wd-controls button {
		min-height: 2.75rem;
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 1rem;
	}

	.wd-controls button {
		cursor: pointer;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}

	.wd-shelf button:focus-visible {
		outline-color: #10151f;
	}
</style>
