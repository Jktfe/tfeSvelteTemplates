<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Tiptoe from '$lib/components/Tiptoe.svelte';

	const shell = catalogShellPropsForSlug('/tiptoe')!;

	const codeExplanation =
		"Every letter is told how near the pointer is, as a number from 0 to 1. CSS does the rest: it stretches the letter upwards by that much, with its feet on the ground. Stretching doesn't change the space a letter takes up, so nothing around it moves. Press one, and they all look up in turn: the further away a letter is, the longer it waits.";
</script>

<svelte:head>
	<title>Tiptoe — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Text', 'Pointer', 'Any font']} {codeExplanation}>
	{#snippet demo()}
		<div class="vpd">
			<section class="garden">
				<p class="crowd"><Tiptoe text="Who's there?" color="#d9b45b" stretch={2.2} /></p>
				<div class="fence" aria-hidden="true"></div>
			</section>

			<section class="purring">
				<h3>Stroke the cat, or poke it</h3>
				<img src={asset('/img/photos/cat.webp')} alt="A black and white cat, giving you its full attention" />
				<p class="cat"><Tiptoe text="Prrrrrrrrrrrrrrrrrrrp" color="#a87b2d" radius={110} /></p>
			</section>

			<section class="sign">
				<h3>Please do not feed the letters</h3>
				<p class="notice">
					<Tiptoe
						text="They have already had breakfast. They will tell you they haven't. They will stand on tiptoe and look sad. Do not believe them."
						color="#a87b2d"
						stretch={1.5}
						radius={90}
					/>
				</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>The words.</td></tr>
				<tr><td><code>radius</code></td><td><code>number</code></td><td><code>160</code></td><td>How near the pointer has to be before a letter notices, in pixels.</td></tr>
				<tr><td><code>stretch</code></td><td><code>number</code></td><td><code>1.8</code></td><td>How tall the nearest letter gets. 2 is twice as tall.</td></tr>
				<tr><td><code>color</code></td><td><code>string</code></td><td>no change</td><td>The colour the nearest letter turns.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.vpd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		color: var(--fg-1);
	}

	h3 {
		margin: 0 0 1rem;
		font: 700 1.5rem/1.25 Georgia, serif;
	}
	p {
		margin: 0;
	}

	/* Night time, with something behind the fence. The moon and the pickets are fine gold lines. */
	.garden {
		position: relative;
		overflow: hidden;
		padding: 7rem 1rem 0;
		border-radius: 0.5rem;
		background: #10151f
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' fill='none' stroke='%23d9b45b' stroke-width='1.2' stroke-linejoin='round'%3E%3Cpath d='M30 6a18 18 0 1 0 12 30A20 20 0 0 1 30 6Z'/%3E%3C/svg%3E")
			no-repeat right 8% top 1.5rem / 3.5rem;
		color: #f4f1ea;
		text-align: center;
		font-family: Georgia, serif;
	}
	.crowd {
		font-size: min(5.5rem, 13cqi); /* One line, even on a small phone. */
		font-weight: 700;
		line-height: 1;
		padding-bottom: calc(4.5rem - 0.25em); /* The fence hides just their feet, at any size. */
	}
	/* Each picket is solid ink, so it hides the letters' feet. */
	.fence {
		position: absolute;
		inset: auto 0 0;
		height: 4.5rem;
		pointer-events: none; /* A tap on a letter's feet still reaches it. */
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='72' fill='%2310151f' stroke='%23d9b45b' stroke-width='1.3' stroke-linejoin='round'%3E%3Cpath fill='none' d='M0 34h32M0 40h32M0 58h32M0 64h32'/%3E%3Cpath d='M7 73V14l9-11 9 11v59'/%3E%3Ccircle cx='16' cy='37' r='1'/%3E%3Ccircle cx='16' cy='61' r='1'/%3E%3C/svg%3E")
			repeat-x left bottom;
	}

	.vpd section {
		container-type: inline-size;
	}

	.purring,
	.sign {
		width: 100%;
		max-width: 34rem;
		margin: 0 auto;
		text-align: center;
	}
	.purring img {
		display: block;
		width: 100%;
		aspect-ratio: 2 / 1;
		object-fit: cover;
		border-bottom: 0.375rem solid #a87b2d;
	}
	.cat {
		padding-top: 0.6em; /* Room to stretch. */
		font: 700 min(3.75rem, 8.5cqi) / 1.2 Georgia, serif; /* So the whole purr fits on one line. */
	}

	/* A sign somebody had made, after the third time. */
	.sign {
		box-sizing: border-box;
		padding: 1.25rem 1.5rem 1.75rem;
		border: 4px double #a87b2d;
	}
	.notice {
		font: 1.25rem/2 Georgia, serif;
	}
</style>
