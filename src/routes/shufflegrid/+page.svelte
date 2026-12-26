<!-- The ShuffleGrid demo: some holiday photographs, a lost property office, paint nobody should buy, and real links. -->
<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import ShuffleGrid, { type ShuffleGridItem } from '$lib/components/ShuffleGrid.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/shufflegrid')!;

	const photo = (file: string, title: string, text: string, tags: string[]) => ({ id: file, title, text, tags, image: asset(`/img/cardstack/${file}.webp`) });
	const argued: ShuffleGridItem[] = [
		photo('mountain-vista', 'Above the clouds', 'About who’d packed the lunch.', ['Cold', 'Up early']),
		photo('desert-dunes', 'The desert', 'About where we’d left the car.', ['No signal']),
		photo('forest-path', 'The forest', 'About the shortcut.', ['No signal', 'My fault']),
		photo('ocean-waves', 'The beach', 'About whose turn it was to get wet.', ['Cold']),
		photo('city-lights', 'The city', 'About dinner, until it was breakfast.', ['Up early', 'My fault']),
		photo('northern-lights', 'The far north', 'We both went quiet, actually.', ['Cold', 'No signal'])
	];

	type Lost = ShuffleGridItem & { ticket: string };
	const lost: Lost[] = [
		{ id: 'glove', ticket: '0114', title: 'One left glove', text: 'Found on a bench.', tags: ['Gloves'] },
		{ id: 'trombone', ticket: '0127', title: 'A trombone', text: 'Left on the quiet carriage.', tags: ['Musical', 'Nobody’s asked'] },
		{ id: 'tortoise', ticket: '0131', title: 'A tortoise', text: 'Handed in twice.', tags: ['Alive', 'Nobody’s asked'] },
		{ id: 'glove-2', ticket: '0132', title: 'Another left glove', text: 'Not the same person.', tags: ['Gloves'] },
		{ id: 'ski', ticket: '0140', title: 'A single ski', text: 'In July.', tags: ['Nobody’s asked'] },
		{ id: 'cake', ticket: '0158', title: 'A birthday cake', text: 'Says “Sorry, Brian”.', tags: ['Eaten'] },
		{ id: 'drum', ticket: '0163', title: 'A drum', text: 'We’ve asked the owner not to hurry.', tags: ['Musical'] },
		{ id: 'parrot', ticket: '0171', title: 'A parrot', text: 'Knows somebody’s PIN.', tags: ['Alive', 'Musical'] },
		{ id: 'mitten', ticket: '0186', title: 'A third left glove', text: 'We’re starting to worry.', tags: ['Gloves', 'Nobody’s asked'] },
		{ id: 'sandwich', ticket: '0190', title: 'Half a sandwich', text: 'Somebody rang about the other half.', tags: ['Eaten'] }
	];

	type Paint = ShuffleGridItem & { colour: string };
	const paint: Paint[] = [
		{ id: 'tuesday', title: 'Damp Tuesday', colour: '#5c6b75', tags: ['Cold'] },
		{ id: 'toast', title: 'Toast, Nearly', colour: '#9a6532', tags: ['Warm'] },
		{ id: 'custard', title: 'School Custard', colour: '#c9a13b', tags: ['Warm', 'Regretted'] },
		{ id: 'pond', title: 'Something in the Pond', colour: '#3f5a37', tags: ['Cold', 'Regretted'] },
		{ id: 'sunburn', title: 'First Day of Holiday', colour: '#a8432f', tags: ['Warm', 'Regretted'] },
		{ id: 'swim', title: 'April Sea', colour: '#1f5566', tags: ['Cold'] }
	];
	let filter = $state('Regretted');

	const links: ShuffleGridItem[] = [
		{ id: 'sankey', title: 'Sankey', text: 'Where Sunday went.', href: '/sankey', tags: ['Charts'] },
		{ id: 'flowchart', title: 'FlowChart', text: 'An argument about tea.', href: '/flowchart', tags: ['Charts'] },
		{ id: 'lightbox', title: 'Lightbox', text: 'Holiday photos.', href: '/lightbox', tags: ['Pictures'] }
	];

	const codeExplanation =
		'The buttons come from the tags on the items, so there’s no second list to keep up to date. Svelte does the moving: animate:flip glides each card from its old place to its new one, and in:fade brings new ones in. Cards that don’t match leave at once. Pressing another button halfway through carries on from wherever the cards have got to.';
</script>

<svelte:head>
	<title>ShuffleGrid — TFE / Svelte Templates</title>
	<meta name="description" content="Press a button, and the cards shuffle. The ones that match glide to their new places. Nothing to install." />
</svelte:head>

<ComponentPageShell {...shell.props} {codeExplanation} tags={['Svelte 5', 'Filter', 'Cards', 'animate:flip', 'Zero dependencies']}>
	{#snippet demo()}
		<section>
			<h3>Places we’ve argued</h3>
			<p>Press a button, and watch the photographs change places.</p>
			<div class="photographs"><ShuffleGrid items={argued} label="Places we’ve argued" /></div>
		</section>

		<section>
			<h3>Lost property</h3>
			<p>Is any of this yours? Please say the tortoise is yours.</p>
			<ShuffleGrid items={lost} label="Lost property">
				{#snippet card(thing)}
					<span class="ticket">No. {thing.ticket}</span>
					<strong class="thing">{thing.title}</strong>
					<span>{thing.text}</span>
				{/snippet}
			</ShuffleGrid>
		</section>

		<section>
			<h3>Paint, reduced to clear</h3>
			<p>Draw your own cards with a snippet, like these and the tickets. This one starts with a button already chosen: <code>{filter || 'everything'}</code>.</p>
			<ShuffleGrid items={paint} label="Paint colours" bind:filter>
				{#snippet card(pot)}
					<span class="paint" style:background={pot.colour}></span>
					<strong>{pot.title}</strong>
				{/snippet}
			</ShuffleGrid>
		</section>

		<section>
			<h3>Cards that go somewhere</h3>
			<p>Give an item an <code>href</code>, and its card is a real link.</p>
			<ShuffleGrid items={links} label="Other components" />
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>ShuffleGridItem[]</code></td><td>required</td><td>The cards: <code>{'{ id, title, text?, icon?, image?, href?, tags? }'}</code>. Each different tag becomes a button.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td>required</td><td>What the cards are. Screen readers say it.</td></tr>
				<tr><td><code>filter</code></td><td><code>string</code></td><td><code>''</code></td><td>The tag that’s chosen, or nothing for everything. Use <code>bind:filter</code> to read or change it.</td></tr>
				<tr><td><code>all</code></td><td><code>string</code></td><td><code>'All'</code></td><td>The words on the button that shows everything.</td></tr>
				<tr><td><code>card</code></td><td><code>Snippet</code></td><td>none</td><td>Draws the inside of each card your way. It’s given the item.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	section + section {
		margin-top: 3rem;
	}
	h3 {
		margin: 0;
	}
	p {
		margin: 0.25rem 0 1.25rem;
	}
	.photographs {
		--shuffle-grid-card: 14rem;
	}
	/* A cloakroom ticket, with its number above a row of holes. */
	.ticket {
		margin: 0 -1rem 0.75rem;
		padding: 0 1rem 0.75rem;
		border-bottom: 3px dotted;
		border-color: rgb(120 120 120 / 0.5);
		font: 0.75rem var(--font-mono);
		letter-spacing: 0.08em;
	}
	.thing {
		font: 400 1.35rem / 1.2 Georgia, serif;
	}
	.paint {
		height: 5rem;
		margin-bottom: 0.25rem;
		border-radius: 0.5rem;
	}
</style>
