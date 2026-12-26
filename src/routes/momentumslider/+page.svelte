<script lang="ts">
	import { asset } from '$app/paths';
	import MomentumSlider from '$lib/components/MomentumSlider.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/momentumslider')!;

	const photo = (name: string, alt: string, title: string, text: string) => ({
		src: asset(`/img/photos/${name}.webp`),
		alt,
		title,
		text
	});

	const board = [
		photo('goose', 'A goose, staring straight at you', 'The Chair', 'Has never lost a vote. Nobody has dared to count.'),
		photo('sheep', 'A sheep with grass in its mouth', 'Deputy Chair', 'Agrees with the Chair.'),
		photo('cat', 'A black and white cat in the dark', 'Head of Security', 'Nobody gets in. This includes staff.'),
		photo('dog', 'A curly blond dog looking up', 'Head of Sales', 'Thinks you’re brilliant. Thinks everybody is.'),
		photo('tortoise', 'A tortoise walking on the grass', 'Head of Payments', 'Your invoice is on its way.'),
		photo('duck', 'A white duck, from the side', 'Our Lawyer', 'You’ll be getting the bill.')
	];

	let index = $state(0);

	const codeExplanation =
		'It’s a row that scrolls, so fingers and trackpads work without any code. CSS lines each picture up in the middle, and turns the others by how far away they are. The script is for the mouse: when you let go, the row carries on at the speed of your hand, and covers a share of what’s left each moment until it’s there.';
</script>

<svelte:head>
	<title>MomentumSlider — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Scroll snap', 'Drag', 'Pictures']} {codeExplanation}>
	{#snippet demo()}
		<div class="report">
			<p class="small">Annual report, page 4</p>
			<h3>Meet the board</h3>
			<MomentumSlider photos={board} bind:index label="The board" />
			<p class="note">
				{index === 0 ? 'Give them a push. Not the Chair.' : `You’re looking at: ${board[index].title}. They know.`}
			</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>photos</code></td>
					<td><code>&#123; src: string; alt: string; title?: string; text?: string &#125;[]</code></td>
					<td>Needed</td>
					<td>The pictures, what’s in each one, and any words to go underneath.</td>
				</tr>
				<tr>
					<td><code>index</code></td>
					<td><code>number</code></td>
					<td><code>0</code></td>
					<td>Which picture is in the middle, counting from 0. Use <code>bind:index</code> to read it, or to move the row yourself.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Photos'</code></td>
					<td>What the pictures are of, for screen readers.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	/* A printed page, so it's paper in both themes. */
	.report {
		padding: 2.5rem 0 2rem;
		border-radius: 0.5rem;
		background: #fbf7ee;
		color: #10151f;
		font-family: Georgia, serif;
	}
	.small,
	h3,
	.note {
		margin: 0;
		padding-inline: 1rem;
		text-align: center;
	}
	.small {
		color: #8a6a1c;
		font-size: 0.9rem;
		font-style: italic;
	}
	h3 {
		margin: 0.4rem 0 1rem;
		font-size: clamp(2.2rem, 7vw, 3.5rem);
		font-weight: 400;
		line-height: 1.1;
	}
	.note {
		margin-top: 1.25rem;
		color: #57504a;
		font-style: italic;
	}
</style>
