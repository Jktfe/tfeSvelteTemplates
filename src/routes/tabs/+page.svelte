<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import Tabs from '$lib/components/Tabs.svelte';

	const shell = catalogShellPropsForSlug('/tabs')!;

	const witnesses = [
		{ id: 'dog', label: 'The dog' },
		{ id: 'toddler', label: 'The toddler' },
		{ id: 'grown-up', label: 'The grown-up' },
		{ id: 'crumbs', label: 'The crumbs' }
	];
	const statements: Record<string, { words: string[]; signed: string }> = {
		dog: {
			words: ['I was asleep. I heard the tin open at four minutes past three. I always hear the tin.', 'By the time I got there, nobody would look at me.'],
			signed: 'One paw print, muddy'
		},
		toddler: {
			words: ['It was the dog. The dog can open tins.', 'My face always looks like this.'],
			signed: 'A drawing of a horse'
		},
		'grown-up': {
			words: ['I only opened the tin to count them. There was one. I put the lid straight back on.', 'I was nowhere near the sofa.'],
			signed: 'Signed quickly, and then again'
		},
		crumbs: {
			words: ['We were found on the arm of the sofa. That’s too high for a toddler.', 'There was a cup of tea next to us. It was still warm.'],
			signed: 'Declined to sign'
		}
	};
	let witness = $state('dog');

	const suspects = witnesses.slice(0, 3).map(({ id, label }) => ({ value: id, label }));
	let accused = $state('');
	const verdicts: Record<string, string> = {
		'': 'Read what everybody said first.',
		dog: 'The dog has never been so hurt.',
		toddler: 'The toddler would like a lawyer, and a nap.',
		'grown-up': 'Correct. They’d like it known that it was a small one.'
	};

	const shelves = [
		{ id: 'top', label: 'Top shelf' },
		{ id: 'drawer', label: 'Salad drawer' },
		{ id: 'door', label: 'The door' }
	];

	const report = [
		{ id: 'crime', label: 'The crime' },
		{ id: 'suspect', label: 'The suspect' }
	];
	let gone = $state('');
	let suspect = $state('');
	let sent = $state('');
	function send(event: SubmitEvent) {
		event.preventDefault();
		sent = `One ${gone}, taken by ${suspect}. The police have stopped laughing.`;
	}

	const reviews: Record<string, string> = {
		Mercury: 'Room had no curtains. Or air.',
		Venus: 'Asked for warm. This was not what I meant.',
		Mars: 'Very quiet. Nice beach, but where’s the sea?',
		Jupiter: 'Could not find anywhere to stand.',
		Saturn: 'Went for the rings. They’re mostly ice. Bring gloves.',
		Uranus: 'The children have not stopped laughing.',
		Neptune: 'Took twelve years to get here. Closed.'
	};
	const planets = Object.keys(reviews).map((name) => ({ id: name, label: name }));

	const codeExplanation =
		'You keep one word, active, and the tab with that id is the one that shows. Each tab is a button, and the arrow keys move along them. Every panel stays on the page, hidden in a way that the browser’s own search can still look inside. The line underneath is one element, and CSS keeps it under the chosen tab, so it slides when that changes.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Keyboard', 'Find in page', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="biscuit" data-theme="light">
				<p class="stamp">Case 14. Still open</p>
				<h3>Who ate the last biscuit?</h3>
				<Tabs tabs={witnesses} bind:active={witness} label="Who ate the last biscuit?">
					{#snippet panel(id)}
						<div class="statement">
							<blockquote>
								{#each statements[id].words as line (line)}<p>{line}</p>{/each}
							</blockquote>
							<p class="signed">{statements[id].signed}</p>
						</div>
					{/snippet}
				</Tabs>
				<div class="answer">
					<SegmentedControl label="It was" options={suspects} bind:value={accused} />
					<p role="status">{verdicts[accused]}</p>
				</div>
				<p class="hint">
					The tabs are for reading, and the buttons under them are for answering. Try pressing Ctrl or ⌘ with F, and
					searching for “warm”. In newer browsers, it opens the right tab.
				</p>
			</section>

			<section class="fridge">
				<h3>Down the side, with tabs inside tabs</h3>
				<Tabs tabs={shelves} vertical label="In the fridge">
					{#snippet panel(id)}
						{#if id === 'top'}
							<label>A note for whoever ate my yoghurt <textarea rows="2"></textarea></label>
							<p class="hint">Look at another shelf and come back. Your note’s still here.</p>
						{:else if id === 'drawer'}
							<p>One carrot. It has been here longer than you have.</p>
						{:else}
							<Tabs tabs={[{ id: 'jars', label: 'Jars' }, { id: 'bottles', label: 'Bottles' }]} label="In the door">
								{#snippet panel(id)}
									<p>{id === 'jars' ? 'Four mustards, all open.' : 'Something green. Nobody’s brave enough.'}</p>
								{/snippet}
							</Tabs>
						{/if}
					{/snippet}
				</Tabs>
			</section>

			<section class="report">
				<h3>In a form</h3>
				<form onsubmit={send}>
					<Tabs tabs={report} label="Report a missing biscuit">
						{#snippet panel(id)}
							{#if id === 'crime'}
								<label>What’s gone? <input bind:value={gone} required /></label>
							{:else}
								<label>Who did it? <input bind:value={suspect} required /></label>
							{/if}
						{/snippet}
					</Tabs>
					<button>Tell the police</button>
				</form>
				<p role="status">{sent}</p>
				<p class="hint">Miss one out, and its tab opens to show you.</p>
			</section>

			<section class="planets">
				<h3>Lots of them, and a colour of their own</h3>
				<Tabs tabs={planets} label="Holiday reviews">
					{#snippet panel(id)}
						<p><span role="img" aria-label="One star out of five">★☆☆☆☆</span> {reviews[id]}</p>
					{/snippet}
				</Tabs>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>tabs</code></td><td><code>Tab[]</code></td><td>—</td><td>Each has an <code>id</code> for your code, and a <code>label</code> for people to read.</td></tr>
				<tr><td><code>panel</code></td><td><code>Snippet&lt;[string]&gt;</code></td><td>—</td><td>What goes below. It’s given the id of the tab it’s for.</td></tr>
				<tr><td><code>active</code></td><td><code>string</code></td><td>the first tab</td><td>The id of the one that’s showing. Use <code>bind:active</code>.</td></tr>
				<tr><td><code>vertical</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Puts the names down the side.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td>—</td><td>What the tabs are about. Screen readers say this.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		max-width: 36rem;
		margin-inline: auto;
	}
	.demo h3 { margin: 0 0 0.75rem; font-size: 1.125rem; }
	.demo p { margin: 0 0 0.75rem; }
	/* A typed statement on paper, which is light by day and by night. */
	.biscuit {
		--tabs-colour: #a87b2d;
		padding: clamp(1.25rem, 5vw, 2.5rem);
		border: 1px solid #d8cfbd;
		background: #fbf7ee;
		color: #10151f;
	}
	.biscuit h3 { margin-bottom: 1.25rem; font: 400 clamp(1.6rem, 5vw, 2.25rem) / 1.15 Georgia, serif; text-transform: none; }
	.stamp { color: #7a5a1c; font: 0.8rem var(--font-mono); letter-spacing: 0.08em; }
	.statement { min-height: 12rem; }
	blockquote { margin: 0; font: 1rem / 1.7 var(--font-mono); }
	.biscuit .signed {
		width: fit-content;
		margin: 1.25rem 0 0;
		padding: 0 2rem 0.35rem 0;
		border-bottom: 1px solid #8a8272;
		font: italic 1.15rem Georgia, serif;
	}
	.answer { display: grid; justify-items: start; gap: 0.75rem; margin-top: 1rem; }
	.hint { font-size: 0.875rem; }
	textarea, input {
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: 0.5rem 0;
		padding: 0.5rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
	}
	.report button {
		min-height: 2.75rem;
		margin: 0.5rem 0 1rem;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.planets { --tabs-colour: #a87b2d; }
</style>
