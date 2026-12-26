<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Accordion from '$lib/components/Accordion.svelte';

	const shell = catalogShellPropsForSlug('/accordion')!;

	const questions = [
		{ id: 'lonely', title: 'Is it lonely?', content: 'Not since the seagull.' },
		{ id: 'day', title: 'What do you do all day?', content: 'I polish the lamp. Then I explain to the seagull that it’s a lamp, and not a rival.' },
		{ id: 'sleep', title: 'Do you ever get used to a very bright light going round and round outside your bedroom window?', content: 'Yes, in about a week. You never get used to something tapping on the glass, wanting toast.' },
		{ id: 'lunch', title: 'What’s for lunch?', content: 'It was going to be a sandwich. Please ask the seagull.' },
		{ id: 'visit', title: 'Can we come and visit?', content: 'yes. come today. the keeper is fine. the keeper is having a lie down. do not bring the keeper anything. how many chips will you have' }
	];

	const packing = [
		{ id: 'weather', title: 'For the weather', open: true },
		{ id: 'dark', title: 'For the dark' },
		{ id: 'seagull', title: 'For the seagull' }
	];

	const booking = [
		{ id: 'you', title: 'About you', open: true },
		{ id: 'chips', title: 'About the chips' }
	];
	let guest = $state('');
	let chips = $state('');
	let sent = $state('');
	function send(event: SubmitEvent) {
		event.preventDefault();
		sent = `Booked for ${guest}. The seagull has written down “${chips}” and underlined it.`;
	}

	const codeExplanation =
		'Each question is a <details> element, which browsers already know how to open and close. They all share a name, and that’s what makes opening one close the others. The smooth opening is CSS: the answer sits in a grid row that grows from 0fr to 1fr, so nobody has to measure how tall it is.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Native HTML', 'Keyboard', 'Forms', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="keeper">
				<p class="heading">Questions people ask the lighthouse keeper</p>
				<Accordion items={questions} />
			</section>

			<section class="packing">
				<p class="heading">What to pack, with several open at once</p>
				<Accordion items={packing} multiple>
					{#snippet answer(item)}
						{#if item.id === 'weather'}
							<ul>
								<li>A coat.</li>
								<li>Another coat, for when the first one blows away.</li>
								<li>A torch, to look for the first one. It’s <a href="#torch">under “For the dark”</a>.</li>
							</ul>
						{:else if item.id === 'dark'}
							<p id="torch">🔦 One torch. You’d think there would be enough light. It only ever points at the sea.</p>
						{:else}
							<p>Chips. This isn’t a suggestion.</p>
						{/if}
					{/snippet}
				</Accordion>
				<p class="hint">Follow the link, and the closed one opens by itself.</p>
			</section>

			<section class="booking">
				<p class="heading">In a form</p>
				<form onsubmit={send}>
					<Accordion items={booking}>
						{#snippet answer(item)}
							{#if item.id === 'you'}
								<label>Your name <input bind:value={guest} required /></label>
							{:else}
								<label>How many, and are they still warm? <input bind:value={chips} required /></label>
							{/if}
						{/snippet}
					</Accordion>
					<button>Book a night</button>
				</form>
				<p role="status">{sent}</p>
				<p class="hint">Miss one out, and it opens to show you.</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>AccordionItem[]</code></td><td>—</td><td>Each has an <code>id</code> for your code, a <code>title</code> and its <code>content</code>. Add <code>open: true</code> for one that’s open to begin with.</td></tr>
				<tr><td><code>multiple</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Lets several be open at once.</td></tr>
				<tr><td><code>answer</code></td><td><code>Snippet&lt;[AccordionItem]&gt;</code></td><td>—</td><td>Draws each answer your own way, for links, lists and pictures. It’s given the item.</td></tr>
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
	.heading { margin: 0 0 0.75rem; font-size: 1.125rem; font-weight: 600; }
	.keeper { --accordion-colour: #d97706; }
	.demo ul { margin: 0; padding-left: 1.25rem; list-style: disc; }
	.demo p { margin: 0; }
	.demo .heading { margin-bottom: 0.75rem; }
	.demo .hint { margin-top: 0.75rem; font-size: 0.875rem; }
	a { color: inherit; text-decoration: underline; }
	input {
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: 0.5rem 0 0;
		padding: 0.5rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
	}
	button {
		min-height: 2.75rem;
		margin: 1rem 0;
		padding: 0 1rem;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
</style>
