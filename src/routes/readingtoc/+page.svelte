<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ReadingTOC from '$lib/components/ReadingTOC.svelte';

	const shell = catalogShellPropsForSlug('/readingtoc')!;

	const variants = { rail: 'Beside the page', top: 'Along the top', drawer: 'In a drawer' };
	let variant = $state<keyof typeof variants>('rail');

	const extras = ['What about biscuits?', 'What about coffee?', 'What about the washing-up?'];
	let extraCount = $state(0);

	const codeExplanation =
		"The component looks through your page for headings, and gives any without an id one of its own. Each entry is an ordinary link, so the browser does the scrolling and the Back button works. As you scroll, a few lines of script find the last heading to reach the top of the window. CSS anchor positioning then slides one highlight to that link. If the page's headings change, the list changes too.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<!-- The button is fixed to the window, so it goes outside the demo's frame. -->
{#if variant === 'drawer'}
	<ReadingTOC target="#tea" variant="drawer" title="Contents" />
{/if}

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Anchor positioning', 'Popover', 'Reading']} {codeExplanation}>
	{#snippet demo()}
		<div class="rt-demo">
			<fieldset>
				<legend>Where should the contents go?</legend>
				{#each Object.entries(variants) as [value, label] (value)}
					<label><input type="radio" name="variant" {value} bind:group={variant} />{label}</label>
				{/each}
			</fieldset>

			<div class={['rt-layout', { beside: variant === 'rail' }]}>
				{#if variant !== 'drawer'}
					<ReadingTOC target="#tea" {variant} offset="5rem" />
				{/if}

				<article id="tea">
					<h2>How to make a cup of tea</h2>
					<p>Anyone can put a bag in a mug. This is about the other kind of tea: the kind that fixes an afternoon.</p>
					<p>It takes six minutes. Four of them are waiting, and the waiting is the good part.</p>

					<h3>Choose a mug</h3>
					<p>You already know which one. It has a chip in the rim, and nobody else is allowed to use it.</p>
					<p>If you're making tea for a guest, give them the second-best mug and say nothing about it.</p>

					<h3>Boil the water</h3>
					<p>Use fresh water. Water that has boiled twice tastes flat, like a joke explained.</p>
					<p>Pour a little into the pot first, swirl it round, and tip it away. A warm pot keeps its heat.</p>

					<h2>The waiting</h2>
					<p>Put in one spoonful for each person, and pour the water over. Then put the lid on and leave it alone.</p>

					<h3>How long is long enough?</h3>
					<p>Three minutes for something light. Four for something that stands up to milk. Five if it's raining.</p>
					<p>Look out of the window. Don't pick up your phone, or it'll be nine minutes and you'll have to start again.</p>

					<h3>If you forget it</h3>
					<p>Everyone does. Pour it on a plant once it's cold, and boil the kettle again. The plant won't mind.</p>

					<h2>The great milk question</h2>
					<p>Families have stopped speaking over this, so tread carefully.</p>

					<h3>Milk first</h3>
					<p>It once stopped thin cups from cracking. Now it's mostly a way to start a conversation.</p>

					<h3>Milk last</h3>
					<p>You can see the colour change, and stop at just the right brown. Most people who say this are right.</p>

					<h2>Drink it</h2>
					<p>Sit down first. Tea drunk standing up only counts as half a cup.</p>
					<p>Then hold the mug in both hands, and don't do anything else until it's gone.</p>

					{#each extras.slice(0, extraCount) as extra (extra)}
						<h2>{extra}</h2>
						<p>That's a whole other article. But yes, please.</p>
					{/each}
				</article>
			</div>

			<p class="rt-more">
				<button type="button" disabled={extraCount === extras.length} onclick={() => extraCount++}>Add a section</button>
				The list notices new headings by itself.
			</p>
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
					<td><code>target</code></td>
					<td><code>string</code></td>
					<td><code>'main'</code></td>
					<td>CSS selector for the part of the page to read headings from.</td>
				</tr>
				<tr>
					<td><code>levels</code></td>
					<td><code>number[]</code></td>
					<td><code>[2, 3, 4]</code></td>
					<td>Which headings to list: 2 means h2, 3 means h3.</td>
				</tr>
				<tr>
					<td><code>variant</code></td>
					<td><code>'rail' | 'top' | 'drawer'</code></td>
					<td><code>'rail'</code></td>
					<td>A list beside the page, a row of links along the top, or a button in the corner.</td>
				</tr>
				<tr>
					<td><code>title</code></td>
					<td><code>string</code></td>
					<td><code>'On this page'</code></td>
					<td>The heading of the list, and the words on the drawer’s button.</td>
				</tr>
				<tr>
					<td><code>offset</code></td>
					<td><code>string</code></td>
					<td><code>'1rem'</code></td>
					<td>Gap to leave above the rail or the row. Raise it if your page has a fixed header.</td>
				</tr>
				<tr>
					<td><code>headings</code></td>
					<td><code>Heading[]</code></td>
					<td><code>—</code></td>
					<td>Give the list yourself, and the links work before JavaScript loads.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	/* Our site has a fixed header, so headings stop below it. */
	:global(html):has(.rt-demo) {
		scroll-padding-top: 5rem;
	}

	.rt-demo {
		display: grid;
		gap: 1.5rem;
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		margin: 0;
		padding: 1rem;
		border: 0;
		border-radius: var(--r-2);
		background: var(--surface);
	}

	legend {
		float: left;
		width: 100%;
		padding: 0;
		color: var(--fg-2);
	}

	label {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.rt-layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
	}

	@media (min-width: 48rem) {
		.rt-layout.beside {
			grid-template-columns: 14rem minmax(0, 1fr);
		}
	}

	article {
		padding: 1.25rem 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}

	article h2 {
		margin: 2.5rem 0 0.75rem;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 1.5rem;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	article h2:first-child {
		margin-top: 0;
	}

	article h3 {
		margin: 1.75rem 0 0.5rem;
		font-size: 1.0625rem;
		font-weight: 600;
	}

	article p {
		margin: 0 0 1rem;
		max-width: 60ch;
		color: var(--fg-2);
		line-height: 1.75;
	}

	.rt-more {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		color: var(--fg-2);
	}

	.rt-more button {
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	.rt-more button:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
