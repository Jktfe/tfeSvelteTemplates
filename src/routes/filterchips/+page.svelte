<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import FilterChips from '$lib/components/FilterChips.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/filterchips')!;

	const shelf = [
		{ photo: 'cat', name: 'A cat who knows half a song', note: 'It’s always the same half.', is: ['Alive', 'Musical'] },
		{ photo: 'duck', name: 'A duck', note: 'It says it was here before the shelf.', is: ['Alive', 'Wet'] },
		{ photo: 'goose', name: 'A goose', note: 'Please only shake with the left.', is: ['Alive', 'Wet', 'Left-handed'] },
		{ photo: 'tortoise', name: 'A tortoise', note: 'Both people say he was running.', is: ['Alive', 'Asked about twice'] },
		{ photo: 'sheep', name: 'Most of a sheep choir', note: 'They’re waiting for the tenor.', is: ['Alive', 'Musical', 'Wet'] },
		{ photo: 'kettle', name: 'A kettle, from the canal', note: 'It sings, then gargles.', is: ['Musical', 'Wet'] },
		{ photo: 'headphones', name: 'Headphones, left ear only', note: 'Or somebody’s wearing them backwards.', is: ['Musical', 'Left-handed'] },
		{ photo: 'clock', name: 'A very loud alarm clock', note: 'Two people rang, to ask us to keep it.', is: ['Musical', 'Asked about twice'] },
		{ photo: 'boots', name: 'Boots from a puddle, all left', note: 'Somewhere, a lot of right feet are furious.', is: ['Wet', 'Left-handed'] },
		{ photo: 'umbrella', name: 'An umbrella, still raining', note: 'Only underneath. We don’t ask.', is: ['Wet', 'Asked about twice'] },
		{ photo: 'scissors', name: 'Left-handed scissors', note: 'Two owners, neither of them cutting it.', is: ['Left-handed', 'Asked about twice'] },
		{ photo: 'mug', name: 'A mug', note: 'Nobody has ever asked for this mug.', is: [] }
	];
	const words = ['Alive', 'Musical', 'Wet', 'Left-handed', 'Asked about twice'];
	const options = words.map((word) => ({ value: word, label: word, count: shelf.filter((thing) => thing.is.includes(word)).length }));

	let chosen = $state<string[]>([]);
	const found = $derived(shelf.filter((thing) => chosen.every((word) => thing.is.includes(word))));
	const allOfIt = $derived(new Intl.ListFormat('en-GB').format(chosen).toLowerCase());
	const howMany = $derived(
		found.length ? `${found.length} of ${shelf.length} things` : `Nothing here is ${allOfIt}. Try again on Thursday.`
	);

	// Say it once they've stopped pressing, or a screen reader would talk over itself.
	let said = $state('');
	$effect(() => {
		const words = howMany;
		const timer = setTimeout(() => (said = words), 500);
		return () => clearTimeout(timer);
	});

	const umbrellas = [
		{ value: 'black', label: 'Black', count: 214 },
		{ value: 'blue', label: 'Blue', count: 31 },
		{ value: 'tartan', label: 'Tartan', count: 9 },
		{ value: 'duck', label: 'Handle like a duck', count: 1 }
	];
	let answer = $state('');

	function send(event: SubmitEvent) {
		event.preventDefault();
		const settledFor = new FormData(event.currentTarget as HTMLFormElement).getAll('umbrella').map(String);
		const number = umbrellas.filter((kind) => settledFor.includes(kind.value)).reduce((sum, kind) => sum + kind.count, 0);
		answer = !number
			? 'Then you’ll get wet.'
			: settledFor.includes('duck')
				? 'The duck on shelf one says that’s her handle.'
				: `We have ${number}. Yours is the one that isn’t here.`;
	}
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Filtering', 'Forms', 'A11y', 'Zero deps']}
	codeExplanation="Each chip is a label with a real check box inside, stretched over it and see-through. So the browser does the pressing, the keyboard and the form, and CSS draws the chip. The page does the narrowing, in one line."
>
	{#snippet demo()}
		<div class="fc-demo">
			<section>
				<h3>The Lost Property Office’s very long shelf</h3>
				<FilterChips label="Only show things that are" {options} bind:selected={chosen} />
				<p class="fc-said" role="status">{said || `${shelf.length} of ${shelf.length} things`}</p>
				<ul class="fc-shelf" role="list">
					{#each found as thing (thing.name)}
						<li>
							<img src={asset(`/img/photos/${thing.photo}.webp`)} alt="" width="320" height="240" loading="lazy" />
							<strong>{thing.name}</strong>
							<span>{thing.note}</span>
						</li>
					{/each}
				</ul>
			</section>

			<section>
				<h3>In a form, in other colours</h3>
				<form class="fc-form" onsubmit={send} onreset={() => (answer = '')}>
					<FilterChips label="Which umbrellas would you settle for?" options={umbrellas} selected={['black']} name="umbrella" />
					<div class="fc-buttons">
						<button type="submit">Ask at the counter</button>
						<button type="reset">Start again</button>
					</div>
					<p role="status">{answer}</p>
				</form>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>—</td><td>The words above the chips.</td></tr>
				<tr><td><code>options</code></td><td><code>{'(string | { value, label, count? })[]'}</code></td><td>—</td><td>Plain words, or a value and a label for each. A count goes after the words.</td></tr>
				<tr><td><code>selected</code></td><td><code>string[]</code></td><td><code>[]</code></td><td>The ones that are chosen. Use <code>bind:selected</code>.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>none</td><td>The name to send them under, if they’re in a form.</td></tr>
				<tr><td><code>--filter-chips-colour</code>, <code>--filter-chips-ink</code></td><td>CSS colours</td><td>dark blue, white</td><td>A chosen chip and its words. Set both on something around the chips.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.fc-demo {
		display: grid;
		gap: 3rem;
	}

	.fc-demo > section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}

	.fc-said {
		min-height: 3em; /* Room for the longest answer, so the shelf doesn't jump. */
		margin: 0;
	}

	.fc-shelf {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
		align-content: start;
		gap: 0.75rem;
		min-height: 20rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A luggage label for each thing, standing on a shelf. */
	.fc-shelf li {
		display: grid;
		align-content: start;
		gap: 0.25rem;
		padding: 0.5rem 0.5rem 0.875rem;
		border-bottom: 4px solid #a87b2d;
		background: #fbf7ee;
		box-shadow: 0 0.25rem 1rem rgb(16 21 31 / 0.14);
		color: #10151f;
		line-height: 1.4;
	}

	.fc-shelf img {
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		margin-bottom: 0.5rem;
		object-fit: cover;
	}

	.fc-shelf strong {
		font: 400 1.125rem/1.3 Georgia, serif;
	}

	.fc-demo h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.fc-form {
		--filter-chips-colour: #d9b45b;
		--filter-chips-ink: #10151f;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}

	.fc-form p {
		min-height: 1.5em;
		margin: 0;
		font-weight: 600;
	}

	.fc-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.fc-buttons button {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 2px solid;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
</style>
