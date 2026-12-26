<script lang="ts">
	import Combobox from '$lib/components/Combobox.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/combobox')!;

	const sauces = [
		{ value: '#c8321f', label: 'Tomato' },
		{ value: '#f3e3bd', label: 'Garlic cream' },
		{ value: '#6f9a37', label: 'Pesto' },
		{ value: '#7a3018', label: 'Barbecue' },
		{ value: '#d9662b', label: 'Spicy tomato' },
		{ value: '#4b2a1a', label: 'Chocolate' }
	];
	const toppings = [
		{ value: 'pineapple', label: 'Pineapple' },
		{ value: 'mushrooms', label: 'Mushrooms, probably' },
		{ value: 'olives', label: 'Olives' },
		{ value: 'chillies', label: 'Chillies' },
		{ value: 'basil', label: 'Basil' },
		{ value: 'onion', label: 'Red onion' },
		{ value: 'bacon', label: 'Bacon' },
		{ value: 'sweetcorn', label: 'Sweetcorn' },
		{ value: 'anchovies', label: 'Anchovies' },
		{ value: 'egg', label: 'Egg' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'garlic', label: 'Garlic' }
	];
	/** A fine line drawing of each one, 48 wide and 48 high. */
	const drawings: Record<string, string> = {
		pineapple: 'M42 24a18 18 0 1 1-36 0 18 18 0 0 1 36 0ZM30 24a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM24 10v4M24 34v4M10 24h4M34 24h4M14 14l3 3M31 31l3 3M34 14l-3 3M17 31l-3 3',
		mushrooms: 'M6 25C6 13 14 7 24 7s18 6 18 18c-4 3-8 3-12 1-1 6 0 10 2 15H16c2-5 3-9 2-15-4 2-8 2-12-1ZM18 26c4-3 8-3 12 0',
		olives: 'M38 24a14 14 0 1 1-28 0 14 14 0 0 1 28 0ZM29 24a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM15 19q2-4 6-5',
		chillies: 'M8 13c4-4 9-3 11 1 3 12 10 20 23 23-17 6-34-4-34-24ZM12 11q0-5-5-7M14 18q3 11 13 16',
		basil: 'M24 4c14 10 14 26 0 38C10 30 10 14 24 4ZM24 11v36M24 20l7-5M24 20l-7-5M24 28l8-5M24 28l-8-5M24 35l6-4M24 35l-6-4',
		onion: 'M4 34a20 20 0 0 1 40 0h-5a15 15 0 0 0-30 0ZM14 34a10 10 0 0 1 20 0h-4a6 6 0 0 0-12 0Z',
		bacon: 'M4 16q7-8 14 0t13 0 13 0v15q-7 8-13 0t-13 0-14 0ZM4 21q7-8 14 0t13 0 13 0M4 27q7-8 14 0t13 0 13 0',
		sweetcorn: 'M12 10q8-4 10 4 0 8-6 9-7-3-4-13ZM29 20q8-3 9 5-1 8-7 8-6-4-2-13ZM14 30q7-3 9 4-1 8-6 8-6-3-3-12Z',
		anchovies: 'M4 24q14-13 29 0-15 13-29 0ZM33 24l11-8q-3 8 0 16ZM11 22v.1M17 19q3 5 0 10M23 20q3 4 0 8',
		egg: 'M7 20C8 8 20 5 28 9s14 8 13 18-10 15-19 14S5 32 7 20ZM33 25a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM19 22q2-3 5-3',
		banana: 'M39 24a15 15 0 1 1-30 0 15 15 0 0 1 30 0ZM24 21v-6M21.5 26l-5 3M26.5 26l5 3',
		garlic: 'M24 4c1 9 5 12 10 17 8 9 2 21-10 21S6 30 14 21c5-5 9-8 10-17ZM24 14c-6 8-6 20 0 28M24 14c6 8 6 20 0 28'
	};

	let sauce = $state<string | null>('#c8321f');
	let chosen = $state(['mushrooms', 'basil']);
	let ordered = $state(false);

	const verdict = $derived.by(() => {
		if (ordered) return chosen.includes('pineapple') ? 'It’s on its way. The chef made it with their eyes shut.' : 'It’s on its way!';
		if (chosen.includes('banana')) return 'Banana. In Sweden, they’d be proud of you.';
		if (chosen.includes('pineapple')) return 'Pineapple. The chef has gone for a little walk.';
		if (sauce === '#4b2a1a') return 'Chocolate sauce. So this is pudding?';
		if (!sauce) return 'No sauce. That’s cheese on toast.';
		if (!chosen.length) return 'No toppings. That’s a warm plate of bread.';
		if (chosen.length > 6) return 'We’ll need a bigger box.';
		return 'A fine choice. The chef approves.';
	});

	/**
	 * Four pieces of each topping. The pizza has 48 places, laid out like the seeds in a sunflower, and each topping
	 * keeps its own four. So nothing lands on top of anything else, even with everything on.
	 */
	const pieces = $derived(
		chosen.flatMap((topping) => {
			const kind = toppings.findIndex((other) => other.value === topping);
			return [0, 1, 2, 3].map((n) => {
				const place = kind + n * 12;
				return { topping, n, turn: place * 137.5, out: Math.sqrt((place + 0.5) / 48) * 38 };
			});
		})
	);

	const codeExplanation =
		'It’s an ordinary text box with a list under it. Typing filters the list. The keyboard never leaves the box: the list only marks which row it’s on, and tells screen readers. The browser puts the list on top of the page, and opens it upwards when there’s no room below.';
</script>

<svelte:head>
	<title>Combobox — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Form', 'Search', 'Choices']} {codeExplanation}>
	{#snippet demo()}
		<div class="pizzeria">
			<div class="table">
				<div class="pizza" style:--sauce={sauce ?? '#f0d49a'} aria-hidden="true">
					{#each pieces as { topping, n, turn, out } (topping + n)}
						<svg viewBox="0 0 48 48" style:--turn="{turn}deg" style:--out="{out}cqi"><path d={drawings[topping]} /></svg>
					{/each}
				</div>
			</div>

			<form class="order" onsubmit={(event) => (event.preventDefault(), (ordered = true))}>
				<h3>Build a pizza</h3>
				<Combobox label="Sauce" name="sauce" options={sauces} bind:value={() => sauce, (choice) => ((sauce = choice), (ordered = false))} />
				<Combobox
					label="Toppings"
					name="topping"
					options={toppings}
					bind:value={() => chosen, (choices) => ((chosen = choices), (ordered = false))}
					multiple
					placeholder="Try pineapple"
					emptyMessage="We don’t have that. Try the place next door."
				/>
				<div class="buttons">
					<button>Order it</button>
					<button type="reset">Start again</button>
				</div>
				<p role="status">{verdict}</p>
			</form>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>Needed</td><td>The words above the box.</td></tr>
				<tr><td><code>options</code></td><td><code>ComboboxOption[]</code></td><td>Needed</td><td>The choices. Each has a <code>value</code> for your code, and a <code>label</code> for people.</td></tr>
				<tr><td><code>value</code></td><td><code>string</code>, <code>string[]</code> or <code>null</code></td><td>nothing chosen</td><td>The choice, or a list of them with <code>multiple</code>. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>multiple</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Lets people choose more than one.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>What to call the choice in a form. With several, each is sent under this name.</td></tr>
				<tr><td><code>placeholder</code></td><td><code>string</code></td><td><code>'Search…'</code></td><td>The hint in an empty box.</td></tr>
				<tr><td><code>emptyMessage</code></td><td><code>string</code></td><td><code>'No matches'</code></td><td>What the list says when nothing matches.</td></tr>
				<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Stops people from changing it.</td></tr>
				<tr><td><code>--combobox-color</code></td><td>CSS</td><td>indigo</td><td>The colour of the row the keyboard is on. Set it on whatever the box is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.pizzeria {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: 2rem;
		align-items: center;
		color: var(--fg-1);
		--combobox-color: light-dark(#8a6a1c, #d9b45b);
	}

	/* A dark table, laid with one gold line. */
	.table {
		padding: 1.75rem;
		border-radius: 0.5rem;
		background: #10151f;
		outline: 1px solid #a87b2d;
		outline-offset: -0.75rem;
	}

	.pizza {
		container-type: inline-size;
		position: relative;
		width: 100%;
		max-width: 20rem;
		margin: auto;
		aspect-ratio: 1;
		border-radius: 50%;
		border: 1.5px solid #d9b45b;
		/* The sauce, deep enough for fine gold lines to show up on it. */
		--deep: color-mix(in srgb, var(--sauce) 42%, #10151f);
		--cheese: rgb(217 180 91 / 0.28);
		/* Cheese, then sauce, then two thin lines round the crust. */
		background:
			radial-gradient(circle at 35% 30%, var(--cheese) 0 9%, transparent 9.5%),
			radial-gradient(circle at 68% 38%, var(--cheese) 0 11%, transparent 11.5%),
			radial-gradient(circle at 40% 68%, var(--cheese) 0 12%, transparent 12.5%),
			radial-gradient(circle at 66% 70%, var(--cheese) 0 8%, transparent 8.5%),
			radial-gradient(circle closest-side, var(--deep) 83%, #d9b45b 83.5% 84%, #2a2418 84.5% 87%, #a87b2d 87.5%, #2a2418 88%);
	}
	.pizza svg {
		position: absolute;
		inset: calc(50% - 5cqi);
		width: 10cqi;
		fill: #10151f;
		stroke: #f0dca8;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
		transform: rotate(var(--turn)) translateY(calc(var(--out) * -1));
	}
	@media (prefers-reduced-motion: no-preference) {
		.pizza svg {
			animation: land 0.4s ease-in;
		}
	}
	@keyframes land {
		from {
			opacity: 0;
			scale: 2.5;
		}
	}

	.order {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
	}
	h3 {
		margin: 0;
		font: 400 1.5rem/1.25 Georgia, serif;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.buttons button {
		padding: 0.75rem 1.5rem;
		border: 1px solid #a87b2d;
		border-radius: 0.5rem;
		background: #10151f;
		color: #f4f1ea;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.buttons [type='reset'] {
		border-color: currentColor;
		background: none;
		color: inherit;
	}
	p {
		min-height: 3em;
		margin: 0;
		font-size: 1.1rem;
	}
</style>
