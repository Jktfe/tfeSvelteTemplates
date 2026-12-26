<script lang="ts">
	import Wobble from '$lib/components/Wobble.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/wobble')!;

	const [ink, slate, gold, cream, brown] = ['#10151f', '#33405a', '#d9b45b', '#efe3c8', '#5b4330'];
	/** From the top down. The sizes are in rem. */
	const books = [
		{ title: 'Balancing for Beginners', cover: gold, wide: 12, tall: 2 },
		{ title: 'How to Stop Buying Books', cover: ink, wide: 15, tall: 2.4 },
		{ title: 'How to Stop Buying Books, Vol. 2', cover: ink, wide: 15, tall: 2.4 },
		{ title: 'Gravity: A Complaint', cover: cream, wide: 13, tall: 3 },
		{ title: 'Drumming, Quietly', cover: slate, wide: 14, tall: 2 },
		{ title: 'The Dog Ate Chapter Four', cover: brown, wide: 16, tall: 2.8 },
		{ title: 'Slow Cooking in a Hurry', cover: gold, wide: 13, tall: 2.2 },
		{ title: 'A Short History of Long Books', cover: slate, wide: 15, tall: 4.4 },
		{ title: 'Knots I Can’t Undo', cover: cream, wide: 12, tall: 2 },
		{ title: 'Famous Leaning Things', cover: ink, wide: 16, tall: 3 },
		{ title: 'The Wrong Map of Wales', cover: brown, wide: 14, tall: 2.2 },
		{ title: 'Please Don’t Take This One', cover: gold, wide: 15, tall: 2.6 },
		{ title: 'The Big Book of Small Islands', cover: ink, wide: 17, tall: 3.6 }
	];

	/** Three houses, 60 wide and 160 tall. The windows that are lit are counted from the top left. */
	const houses = [
		{ walls: 'M10 160V50L40 14l30 36v110', lit: [1, 4], amount: 30 },
		{ walls: 'M10 160V52h8V42h8V32h8V22h12v10h8v10h8v10h8v108', lit: [0, 3, 5], amount: 60 },
		{ walls: 'M10 160V50c14-2 16-14 16-24 8 0 8-12 14-12s6 12 14 12c0 10 2 22 16 24v110', lit: [2], amount: 45 }
	];
</script>

<svelte:head>
	<title>Wobble — TFE Svelte Templates</title>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Scrolling', 'Spring', 'Zero dependencies']}
	codeExplanation="While something scrolls, the component measures how fast it's moving on the screen. That pushes the top over, a pretend spring pulls it back, and CSS leans everything by that much."
>
	{#snippet demo()}
		<div class="vcd">
			<section>
				<h3>A very tall pile of books</h3>
				<p>Scroll down it. Quickly, if you dare. Somebody’s left their tea on top.</p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="study" role="region" aria-label="A very tall pile of books" tabindex="0">
					<Wobble>
						<div class="pile">
							<svg class="tea" viewBox="0 0 48 48" aria-hidden="true">
								<path class="steam" d="M18 18q-4-4 0-8t0-8M27 18q-4-4 0-8t0-8" />
								<path d="M10 23h26v8q0 11-13 11T10 31zM36 26q8-1 7 5t-9 5M5 46h36" />
							</svg>
							{#each books as { title, cover, wide, tall } (title)}
								<div class={['book', { pale: cover === gold || cover === cream }]} style:background-color={cover} style:max-width="{wide}rem" style:min-height="{tall}rem">{title}</div>
							{/each}
							<div class="table"></div>
						</div>
					</Wobble>
				</div>
			</section>

			<section>
				<h3>A street on a windy night</h3>
				<p>These wobble when the whole page scrolls. The estate agent said “lively”.</p>
				<div class="street">
					{#each houses as { walls, lit, amount } (walls)}
						<Wobble {amount}>
							<svg class="house" viewBox="6 10 68 151" aria-hidden="true">
								<path d="{walls}z" />
								{#each { length: 6 }, i}
									<rect class={{ lit: lit.includes(i) }} x={i % 2 ? 46 : 20} y={60 + Math.floor(i / 2) * 25} width="14" height="17" />
								{/each}
								<path d="M33 160v-15a7 7 0 0 1 14 0v15" />
							</svg>
						</Wobble>
					{/each}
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
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td>—</td>
					<td>What wobbles.</td>
				</tr>
				<tr>
					<td><code>amount</code></td>
					<td><code>number</code></td>
					<td><code>100</code></td>
					<td>How far the top leans over in a fast scroll, in pixels. It's never more than half the height.</td>
				</tr>
				<tr>
					<td><code>…rest</code></td>
					<td><code>HTMLAttributes</code></td>
					<td>—</td>
					<td>Anything else you'd put on a <code>&lt;div&gt;</code>, such as <code>class</code> or <code>id</code>.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.vcd {
		display: grid;
		gap: 2.5rem;
	}

	h3 {
		margin: 0 0 0.5rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	p {
		margin: 0 0 0.75rem;
	}

	.study {
		height: 28rem;
		overflow: hidden auto;
		border-radius: 0.75rem;
		background: linear-gradient(#fbf7ee, #ece2cd);
	}

	.study:focus-visible {
		outline: 3px solid #a87b2d;
		outline-offset: 3px;
	}

	.pile {
		display: grid;
		justify-items: center;
		padding: 2.5rem 1rem 1.5rem;
	}

	svg {
		display: block;
		fill: none;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.tea {
		width: 4.5rem;
		stroke: #10151f;
	}

	.steam {
		stroke: #a87b2d;
	}

	.book {
		display: grid;
		place-content: center;
		width: 78%;
		padding: 0.25rem 1.75rem;
		border-radius: 0.2rem;
		/* A shadow under the cover above, and a gold band near each end. */
		box-shadow:
			inset 0 0.2rem 0.25rem -0.1rem rgb(0 0 0 / 0.35),
			inset 0 -1px rgb(0 0 0 / 0.3);
		background-image: linear-gradient(90deg, transparent 0.75rem, var(--band) 0 0.9rem, transparent 0 calc(100% - 0.9rem), var(--band) 0 calc(100% - 0.75rem), transparent 0);
		--band: #d9b45b;
		color: #f4f1ea;
		font-family: Georgia, serif;
		line-height: 1.25;
		text-align: center;
	}

	.pale {
		--band: #10151f;
		color: #10151f;
	}

	/* Nobody stacks books neatly. */
	.book:nth-of-type(3n) {
		translate: 0.5rem;
	}
	.book:nth-of-type(4n) {
		translate: -0.6rem;
	}

	.table {
		width: 95%;
		max-width: 24rem;
		border-top: 2px solid #10151f;
	}

	.street {
		display: flex;
		align-items: end;
		justify-content: center;
		gap: 4%;
		padding: 3rem 1rem 0;
		overflow: hidden;
		border-radius: 0.75rem;
		background: radial-gradient(circle 1.1rem at 88% 16%, #f4e3b5 95%, transparent), linear-gradient(#10151f, #1d2536);
	}

	.house {
		width: clamp(3.5rem, 18vw, 7rem);
		fill: #161d2c; /* So the moon doesn't shine through the walls. */
		stroke: #f4f1ea;
		stroke-width: 1.1;
	}

	.lit {
		fill: #d9b45b;
		stroke: #d9b45b;
	}
</style>
