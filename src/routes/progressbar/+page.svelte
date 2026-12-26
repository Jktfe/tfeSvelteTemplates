<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import ProgressBar from '$lib/components/ProgressBar.svelte';

	const shell = catalogShellPropsForSlug('/progressbar')!;

	const story = [
		{ pieces: 0, says: 'Twelve pieces and a bag of screws. How hard can it be?' },
		{ pieces: 3, says: 'Dave says nobody needs the instructions.' },
		{ pieces: null, says: 'Dave can’t find the Allen key.' },
		{ pieces: 7, says: 'It was behind Dave’s ear.' },
		{ pieces: 4, says: 'Step 4 was upside down.' },
		{ pieces: 11, says: 'It looks like a wardrobe, if you stand over there.' },
		{ pieces: 12, says: 'Finished, with three screws left over. “They’re spares.”' }
	];
	let step = $state(0);

	const codeExplanation =
		'It’s the browser’s own progress element, which screen readers already know about. The browser’s drawing is hidden, and the full part is a background that slides to its new width. Leave the number as null until you know it, and the bar drifts from side to side.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Progress', 'Loading', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="wardrobe">
				<h3>Dave builds a wardrobe</h3>
				<ProgressBar label="Flat-pack wardrobe" value={story[step].pieces} max={12} format={(done, all) => `${done} of ${all} pieces`} />
				<p role="status">{story[step].says}</p>
				<button type="button" onclick={() => (step = (step + 1) % story.length)}>
					{step === story.length - 1 ? 'Build another one' : 'Carry on'}
				</button>
			</section>

			<section class="others">
				<h3>Other things that take a while</h3>
				<ProgressBar label="Kettle, being watched" value={null} />
				<ProgressBar label="Reading the terms and conditions" value={1} max={412} format={(page, last) => `page ${page} of ${last}`} />
				<ProgressBar label="Nearly there, says the computer" value={99.6} />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>Required</td><td>What they’re waiting for.</td></tr>
				<tr><td><code>value</code></td><td><code>number | null</code></td><td>Required</td><td>How far it’s got, or <code>null</code> if you don’t know yet.</td></tr>
				<tr><td><code>max</code></td><td><code>number</code></td><td><code>100</code></td><td>What it’s counting up to.</td></tr>
				<tr><td><code>format</code></td><td><code>(value, max) =&gt; string</code></td><td>A percentage</td><td>Your own words for the number, such as “7 of 12 pieces”.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem; max-width: 32rem; margin-inline: auto; }
	section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
	h3, p { margin: 0; }
	h3 { font-size: 1.5rem; line-height: 1.2; }
	.wardrobe p { min-height: 3em; line-height: 1.5; } /* Room for two lines, so the button stays put. */
	button { justify-self: start; min-height: 2.75rem; padding: 0.5rem 1.25rem; border: 1px solid currentColor; border-radius: 0.5rem; background: none; color: inherit; font: inherit; cursor: pointer; }
	button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
	.others { gap: 1.5rem; --progress-colour: #0f8a5f; }
</style>
