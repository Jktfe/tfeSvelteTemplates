<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Timeline from '$lib/components/Timeline.svelte';

	const shell = catalogShellPropsForSlug('/timeline')!;

	// The number in the circle is how many goats we have.
	const goat = [
		{ when: 'Monday', icon: '0', title: 'We do not want a goat', text: 'Everyone agrees. We shake hands on it.' },
		{ when: 'Tuesday', icon: '0', title: 'We go to look at a goat', text: 'Only to look.' },
		{ when: 'Tuesday, ten minutes later', icon: '1', title: 'We have a goat', text: 'Nobody can explain it.' },
		{ when: 'Wednesday', icon: '1', title: 'We write down the rules', text: 'No goats in the kitchen. No goats on the sofa.' },
		{ when: 'Thursday', icon: '1', title: 'The goat eats the rules' },
		{ when: 'Friday', icon: '1', title: 'The goat has the sofa', text: 'We sit on the floor. It seems fair.' },
		{ when: 'Saturday', icon: '2', title: 'We have two goats', text: 'We only went to look.' }
	];

	const steps = ['Find your shoes', 'Find the other shoe', 'Find your keys', 'Go back for your phone', 'Leave the house'];
	let done = $state(2);
	const leaving = $derived(
		steps.map((title, i) => ({
			title,
			when: i < done ? 'Done' : i === done ? 'Now' : 'Later',
			icon: i < done ? '✓' : String(i + 1),
			done: i < done
		}))
	);

	const codeExplanation =
		"It's an ordinary numbered list, and each item draws the piece of line that leads to the next. Items further down the page wait until you scroll to them, and then CSS pops the marker, slides in the card and draws the line. The timeline looks at how much room it has, and puts cards on both sides if they fit.";
</script>

<svelte:head>
	<title>Timeline — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Scroll', 'Story']} {codeExplanation}>
	{#snippet demo()}
		<div class="tld">
			<section class="goats">
				<h3>How we came to own a goat</h3>
				<p>The number is how many goats we have.</p>
				<Timeline items={goat} />
			</section>

			<section class="leaving">
				<h3>Getting out of the house</h3>
				<Timeline items={leaving} />
				<button type="button" onclick={() => (done = done < steps.length ? done + 1 : 0)}>
					{done < steps.length ? steps[done] : "It's raining. Go back in"}
				</button>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>TimelineItem[]</code></td><td>required</td><td>What happened, in order. Each has a <code>when</code> and a <code>title</code>, and can have a <code>text</code>, an <code>icon</code>, an <code>href</code> and <code>done</code>. Set <code>done</code> to false for things still to come.</td></tr>
				<tr><td><code>--timeline-color</code></td><td>CSS</td><td><code>#b45309</code></td><td>The colour of the line and markers. Set it on whatever the timeline is inside.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.tld {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		color: var(--fg-1);
	}

	h3 {
		margin: 0 0 1.25rem;
		font: 400 clamp(1.6rem, 5vw, 2.25rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	.goats {
		--timeline-color: #d9b45b;
		padding: clamp(1.25rem, 5vw, 3rem);
		border-radius: var(--r-2);
		background: #10151f;
		color: #f4f1ea;
		font-family: Georgia, serif;
	}
	.goats h3 {
		margin-bottom: 0.5rem;
	}
	.goats p {
		margin: 0 0 2rem;
		color: #c9c4b8;
	}

	.leaving {
		--timeline-color: #a87b2d;
		max-width: 24rem;
	}

	button {
		margin-top: 1.5rem;
		padding: 0.625rem 1.25rem;
		border: 2px solid;
		border-radius: 2rem;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
