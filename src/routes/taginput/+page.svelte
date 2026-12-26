<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import TagInput from '$lib/components/TagInput.svelte';

	const shell = catalogShellPropsForSlug('/taginput')!;

	let fillings = $state(['Cheese', 'Tomato']);

	function check(filling: string) {
		if (/pineapple/i.test(filling)) return 'Pineapple? We’ve talked about this.';
		if (/sandwich/i.test(filling)) return 'A sandwich in a sandwich? Where does it end?';
		if (filling.length > 30) return 'That won’t fit in a sandwich.';
	}

	/** Red, gold, green, blue, plum and brown. */
	const colours = ['#7d2e22', '#8a6a1c', '#4c5a34', '#34445f', '#5c3a4a', '#6b4a2b'];
	/** What colour some fillings really are. Anything else, such as socks, gets a surprise. */
	const known = [/tomato|jam|bacon|ketchup/i, /cheese|egg|mustard|honey|chips/i, /lettuce|cucumber|pickle|cress/i, /tuna|sardine/i, /ham|onion|beetroot/i, /beef|chicken|sausage|peanut/i];

	/** Turns a word into a number. The same word always gives the same one. */
	const number = (filling: string) => [...filling.toLowerCase()].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
	/** The colour of every layer, from the bottom up. If it matches the one below, it takes the next colour along. */
	const layers = $derived.by(() => {
		let below = -1;
		return fillings.map((filling) => {
			const real = known.findIndex((words) => words.test(filling));
			let pick = real < 0 ? number(filling) % colours.length : real;
			if (pick === below) pick = (pick + 1) % colours.length;
			below = pick;
			return colours[pick];
		});
	});
	/** How thick each layer is, in rems. There are 7 thicknesses and 6 colours, so the two don't go up in step. */
	const thickness = (filling: string) => 1.4 + (number(filling) % 7) * 0.18;

	const verdicts = [
		'That’s just bread.',
		'A sad sandwich.',
		'A snack.',
		'A proper lunch.',
		'You’ll need both hands.',
		'You’ll need somebody else’s hands.',
		'It has started to lean.',
		'The table would like a word.',
		'Please warn the neighbours.',
		'A pigeon has moved in.'
	];
	const verdict = $derived(verdicts[Math.min(fillings.length, verdicts.length - 1)]);
	/** The taller it is, the more it leans. */
	const lean = $derived(Math.max(0, fillings.length - 4) * 1.6);

	let guests = $state(['The cat next door']);
	let sent = $state('');
	function send(event: SubmitEvent) {
		event.preventDefault();
		sent = new FormData(event.currentTarget as HTMLFormElement).getAll('guest').join(' + ');
	}

	const codeExplanation =
		'The tags are an ordinary list of words, and the box is an ordinary text box. Typing a comma, pressing Enter, pasting a list and leaving the box all go through one function, add(). It turns each word into a tag, or keeps it in the box and says why. In a form, each tag also has a hidden input, so it’s sent like any other answer.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Keyboard', 'Touch', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="lunch">
				<TagInput bind:value={fillings} label="What’s in the sandwich?" placeholder="Add a filling" max={12} {check} />
				<p class="hint">Press Enter after each one, or paste <code>egg, onion, socks</code>. Then try pineapple.</p>

				<div class="plate" aria-hidden="true">
					<div class="sandwich">
						{#if fillings.length >= 9}<svg class="pigeon" viewBox="0 0 48 48"><path d="M10 16c1-6 5-9 9-8s6 5 6 9c8 2 14 9 19 17-9 2-18 3-24-1-7-4-9-10-8-16l-6 1ZM16 13v.1M22 24c6 0 11 3 15 8M22 34l-2 9M27 35l-1 8M17 43h12" /></svg>{/if}
						<div class="bread top" style:rotate="{lean}deg" style:translate="{fillings.length * lean * 0.35}px"></div>
						{#each fillings.toReversed() as filling, i (filling)}
							<div
								class="filling"
								style:--colour={layers[fillings.length - 1 - i]}
								style:--thickness="{thickness(filling)}rem"
								style:rotate="{lean * (1 - i / fillings.length)}deg"
								style:translate="{(fillings.length - i) * lean * 0.3 + ((fillings.length - i) % 2 ? 4 : -4)}px"
							>
								{filling}
							</div>
						{/each}
						<div class="bread"></div>
					</div>
				</div>
				<p class="verdict">{verdict}</p>
			</section>

			<form class="party" onsubmit={send}>
				<TagInput bind:value={guests} label="Who’s coming to the party?" placeholder="Add a guest" name="guest" />
				<button>Send the invitations</button>
				<output>{sent ? `Sent to: ${sent}` : 'Nobody has been invited yet.'}</output>
			</form>

			<section>
				<TagInput value={['One sheep', 'Another sheep', 'The gate']} label="Already eaten by the dragon" disabled />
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
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>The question, or the name of the list. Everybody sees it.</td>
				</tr>
				<tr>
					<td><code>value</code></td>
					<td><code>string[]</code></td>
					<td><code>[]</code></td>
					<td>The tags. Use <code>bind:value</code>.</td>
				</tr>
				<tr>
					<td><code>placeholder</code></td>
					<td><code>string</code></td>
					<td><code>''</code></td>
					<td>Shown in the empty box.</td>
				</tr>
				<tr>
					<td><code>max</code></td>
					<td><code>number</code></td>
					<td>No limit</td>
					<td>The most tags there can be.</td>
				</tr>
				<tr>
					<td><code>check</code></td>
					<td><code>(tag) =&gt; string | false | undefined</code></td>
					<td>—</td>
					<td>Say why a tag isn’t allowed. Return nothing if it’s fine.</td>
				</tr>
				<tr>
					<td><code>name</code></td>
					<td><code>string</code></td>
					<td>—</td>
					<td>In a form, every tag is sent under this name.</td>
				</tr>
				<tr>
					<td><code>disabled</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Shows the tags, but nobody can change them, and a form doesn’t send them.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
		max-width: 34rem;
		--tag-paper: light-dark(#efe4c8, #4a3c1c);
	}
	.hint,
	.verdict {
		margin: 0.5rem 0 0;
	}

	.plate {
		overflow: hidden;
		padding: 2.5rem 1rem 0;
	}
	.sandwich {
		position: relative;
		display: grid;
		justify-items: center;
		width: min(15rem, 80%);
		margin-inline: auto;
		border-bottom: 3px solid #a87b2d; /* The plate. */
	}
	.sandwich > * {
		transition:
			rotate 0.4s,
			translate 0.4s;
	}
	.bread {
		box-sizing: border-box;
		width: 100%;
		height: 1.75rem;
		border: 1.5px solid #a87b2d;
		border-radius: 0.4rem;
		background: #fbf7ee;
		box-shadow: inset 0 0 0 3px #fbf7ee, inset 0 0 0 4px #d9b45b; /* A second fine line, for the crust. */
	}
	.top {
		height: 2.25rem;
		border-radius: 1.5rem 1.5rem 0.4rem 0.4rem;
	}
	.filling {
		box-sizing: border-box;
		width: 106%;
		padding: 0 0.75rem;
		overflow: hidden;
		border: 1px solid #d9b45b;
		border-radius: 0.3rem;
		background: var(--colour);
		color: #fbf7ee;
		font: italic 1rem/var(--thickness) Georgia, serif;
		text-align: center;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.pigeon {
		position: absolute;
		top: -2rem;
		left: 62%;
		z-index: 1;
		width: 2.75rem;
		fill: #fbf7ee;
		stroke: #a87b2d;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.verdict {
		font: italic 1.25rem/1.4 Georgia, serif;
		text-align: center;
	}
	@media (prefers-reduced-motion: no-preference) {
		.filling {
			animation: drop 0.35s ease-in;
		}
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-4rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sandwich > * {
			transition: none;
		}
	}

	form {
		display: grid;
		gap: 0.5rem;
		justify-items: start;
	}
	form > :global(.tag-input) {
		width: 100%;
	}
	button {
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
