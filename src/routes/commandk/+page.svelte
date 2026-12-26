<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import CommandK, { type CommandItem } from '$lib/components/CommandK.svelte';

	const shell = catalogShellPropsForSlug('/commandk')!;

	let open = $state(false);
	let bill = $state<{ food: string; pence: number }[]>([]);
	const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
	const total = $derived(pounds(bill.reduce((sum, { pence }) => sum + pence, 0)));

	// For people who can't see the bill: what's just gone on it, and what it comes to now.
	const news = $derived(bill.length ? `${bill.at(-1)!.food}, ${pounds(bill.at(-1)!.pence)}. ${bill.length === 1 ? 'One thing' : `${bill.length} things`} on the bill. Total ${total}.` : 'Nothing ordered yet.');

	const order = (food: string, pence: number) => () => {
		if (bill.length < 12) bill.push({ food, pence });
	};

	const items: CommandItem[] = [
		{ group: 'Drinks', label: 'Pot of tea', description: 'With a cosy, so there’s no rush', action: order('Pot of tea', 280) },
		{ group: 'Drinks', label: 'Hot chocolate', description: 'More marshmallow than drink', keywords: 'cocoa', action: order('Hot chocolate', 340) },
		{ group: 'Drinks', label: 'Iced lemonade', description: 'Sour enough to make you wink', keywords: 'cold', action: order('Iced lemonade', 260) },
		{ group: 'Cakes', label: 'Birthday cake', description: 'Nobody checks whose', action: order('Birthday cake', 420) },
		{ group: 'Cakes', label: 'Cupcake', description: 'Gone in two bites', keywords: 'bun', action: order('Cupcake', 250) },
		{ group: 'Cakes', label: 'Cake of the day', description: 'It’s always carrot', action: order('Cake of the day', 390) },
		{ group: 'Cakes', label: 'Biscuit', description: 'Good for dunking', keywords: 'cookie', action: order('Biscuit', 90) },
		{ group: 'Tidy up', label: 'Tear up the bill', description: 'We saw nothing', keywords: 'clear empty reset undo', action: () => (bill = []) },
		{ group: 'Pages', label: 'All components', href: '/components', keywords: 'browse' },
		{ group: 'Pages', label: 'CommandK', href: '/commandk' }
	];

	const codeExplanation =
		"The browser's own <dialog> does the hard parts: it keeps Tab inside, closes on Escape, and puts focus back afterwards. Your cursor stays in the search box the whole time, and the arrow keys only move a highlight. As you type, items whose name starts with your words come first, then names that contain them, then everything else that matches.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Native dialog', 'Search', 'Navigation']} {codeExplanation}>
	{#snippet demo()}
		<div class="ckd">
			<section>
				<h3>Order at the tea room</h3>
				<p class="sr-only" role="status">{news}</p>
				<div class="ckd-table">
					<div class="ckd-bill">
						<p class="ckd-shop">The Tea Room</p>
						{#if bill.length}
							<ol role="list">
								{#each bill as { food, pence }, i (i)}<li><span>{food}</span> <span>{pounds(pence)}</span></li>{/each}
							</ol>
						{/if}
						<p class="ckd-total">
							{#if bill.length}<span>Total</span> <span>{total}</span>{:else}Nothing ordered yet.{/if}
						</p>
					</div>
				</div>
				<button type="button" onclick={() => (open = true)}>Order something</button>
				<p>
					Or press <kbd>⌘J</kbd>, or <kbd>Ctrl+J</kbd>. Type <kbd>cake</kbd>, and see which one comes first.
				</p>
			</section>

			<section>
				<h3>You’ve already met it</h3>
				<p>
					This site’s own search is the same component, with every page in it. Press <kbd>⌘K</kbd> or
					<kbd>Ctrl+K</kbd> to try it.
				</p>
			</section>
		</div>

		<CommandK {items} bind:open hotkey="j" label="What would you like?" />
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>items</code></td>
					<td><code>CommandItem[]</code></td>
					<td><code>—</code></td>
					<td>The pages and actions to choose from.</td>
				</tr>
				<tr>
					<td><code>open</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Whether it's open. Use <code>bind:open</code> to open it from your own button.</td>
				</tr>
				<tr>
					<td><code>hotkey</code></td>
					<td><code>string</code></td>
					<td><code>'k'</code></td>
					<td>The key that opens it, along with ⌘ or Ctrl.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Search'</code></td>
					<td>What the search box says until someone types. Screen readers use it too.</td>
				</tr>
			</tbody>
		</table>
		<p>
			Each item has a <code>label</code>, and either an <code>href</code> or an <code>action</code>. You can add a
			<code>description</code>, a <code>group</code> to list it under, and <code>keywords</code> for other words that should find it.
		</p>
	{/snippet}
</ComponentPageShell>

<style>
	.ckd {
		position: relative; /* Keeps the hidden words where they belong. */
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.5rem;
	}

	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	p {
		margin: 0;
		color: var(--fg-2);
	}

	/* A table with a paper bill on it, the same in both themes. */
	.ckd-table {
		display: grid;
		place-items: center;
		padding: clamp(1rem, 5vw, 2.5rem);
		border-radius: var(--r-2);
		background: #d6c9ac;
	}
	.ckd-table > div {
		transform: rotate(-1.5deg);
	}
	.ckd-bill {
		box-sizing: border-box;
		width: min(22rem, 100%);
		min-height: 14rem;
		padding: 1.75rem 1.5rem 2.25rem;
		background: #fbf7ee;
		color: #10151f;
		font: 0.95rem / 1.5 var(--font-mono);
		--tear: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / 14px 7px repeat-x;
		-webkit-mask: linear-gradient(#000 0 0) top / 100% calc(100% - 7px) no-repeat, var(--tear);
		mask: linear-gradient(#000 0 0) top / 100% calc(100% - 7px) no-repeat, var(--tear);
	}
	.ckd-bill p {
		color: inherit;
	}
	.ckd-bill .ckd-shop {
		margin-bottom: 1rem;
		font: italic 1.6rem Georgia, serif;
		text-align: center;
	}
	ol {
		margin: 0 0 0.75rem;
		padding: 0;
		list-style: none;
	}
	li,
	.ckd-total {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}
	.ckd-total {
		padding-top: 0.75rem;
		border-top: 1px dashed #8a7a55;
		font-weight: 700;
	}

	button {
		justify-self: start;
		padding: 0.625rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	kbd {
		padding: 0.05em 0.35em;
		border-radius: var(--r-1);
		background: var(--surface-2);
		color: var(--fg-1);
		font-family: var(--font-mono);
		font-size: 0.92em;
	}
</style>
