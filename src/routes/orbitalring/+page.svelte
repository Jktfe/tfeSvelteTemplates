<script lang="ts">
	import OrbitalRing from '$lib/components/OrbitalRing.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/orbitalring')!;

	const worries = ['Is the door locked?', 'What I said in 2009', 'Bins', 'Do fish sleep?'];
	// The lines of each picture, on a 48 by 48 square.
	const washing = [
		'M18 7h12v16l8 8c4 5-2 11-8 7L19 29c-1-1-1-2-1-4ZM18 13h12M24 32c2-1 4-3 4-6', // A sock.
		'M17 9L6 16l5 8 5-3v19h16V21l5 3 5-8-11-7c-1 4-13 4-14 0Z', // A shirt.
		'M12 11h24l4 26H27l-3-14-3 14H8ZM12 16h24', // Shorts.
		'M15 41V25l-6-6c-3-4 2-7 5-4l4 4v-7c0-6 15-6 15 4v25ZM15 35h18', // A mitten.
		'M14 13c0-7 20-7 20 0s-20 8-20 0ZM16 18l-3 20h9l1-19M28 18l4 17h8l-7-18M13 38v4M17.5 38v4M22 38v4' // A scarf.
	];
	let snoozes = $state(0);

	const codeExplanation =
		'Each item sits at the top of an invisible arm. CSS turns the arm, and turns the item back by the same amount so it stays upright. Starting each one part of the way round spaces them out. The only script is the Pause button.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Accessible']} {codeExplanation}>
	{#snippet demo()}
		<div class="or-demo">
			<section class="night">
				<h3>3am</h3>
				<OrbitalRing items={worries} label="Things on my mind" seconds={30}>
					{#snippet center()}
						<!-- A clock. Each snooze is nine minutes: 54 degrees for the long hand, and 4.5 for the short one. -->
						<button type="button" class="clock" aria-label="Snooze" onclick={() => snoozes++}>
							<svg viewBox="0 0 48 48" aria-hidden="true">
								<path d="M24 24V13" style:rotate="{90 + snoozes * 4.5}deg" />
								<path d="M24 24V5" style:rotate="{snoozes * 54}deg" />
								<circle cx="24" cy="24" r="1.2" />
							</svg>
						</button>
					{/snippet}
					{#snippet item(worry)}
						<span class="worry">{worry}</span>
					{/snippet}
				</OrbitalRing>
				<p role="status">{snoozes ? `${snoozes * 9} more minutes. They’re all still here.` : 'Press the clock to snooze.'}</p>
			</section>

			<section class="laundry">
				<h3>The dryer goes the other way, and faster</h3>
				<div class="drum">
					<OrbitalRing items={washing} label="In the dryer" seconds={6} reverse>
						{#snippet center()}<em>One sock short.</em>{/snippet}
						{#snippet item(lines)}<svg viewBox="0 0 48 48" aria-hidden="true"><path d={lines} /></svg>{/snippet}
					</OrbitalRing>
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>items</code></td><td><code>T[]</code></td><td>required</td><td>What goes round.</td></tr>
				<tr><td><code>item</code></td><td><code>Snippet&lt;[T, number]&gt;</code></td><td>required</td><td>Draws one item.</td></tr>
				<tr><td><code>center</code></td><td><code>Snippet</code></td><td>none</td><td>Stays in the middle.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td>none</td><td>What the items are.</td></tr>
				<tr><td><code>seconds</code></td><td><code>number</code></td><td><code>20</code></td><td>How long once round takes.</td></tr>
				<tr><td><code>reverse</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Goes the other way.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.or-demo { display: grid; gap: 1.5rem; }
	section { padding: clamp(1.25rem, 5vw, 3rem); border-radius: var(--r-2); font-family: Georgia, serif; text-align: center; }
	h3 { margin: 0 0 1rem; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	p { margin: 1rem 0 0; font-style: italic; }
	svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

	/* A clock face with worries where the hours should be. */
	.night { padding-inline: 0; --orbit-size: 36rem; --orbit-item: 7rem; --orbit-path: 1px solid #d9b45b59; background: #10151f; color: #f4f1ea; }
	.worry { padding: 0.25rem; background: #10151f; font-size: clamp(0.875rem, 3.5vw, 1.125rem); font-style: italic; line-height: 1.25; }
	.clock { display: block; width: clamp(2.75rem, 14vw, 12rem); padding: 0; border: 0; border-radius: 50%; background: none; color: #d9b45b; cursor: pointer; }
	.clock svg { stroke-width: 0.9; }
	.clock path { transform-origin: 50% 50%; }
	.clock circle { fill: currentColor; }
	.clock:focus-visible { outline: 2px solid; outline-offset: 2px; }

	/* Washing, going round in a drum. */
	.laundry { background: #fbf7ee; color: #10151f; }
	.drum { --orbit-size: 20rem; --orbit-item: 5rem; box-sizing: border-box; max-width: 22rem; margin: 2rem auto 0.6rem; padding: 0.75rem; border: 1.5px solid; border-radius: 50%; outline: 1.5px solid #a87b2d; outline-offset: 0.6rem; }
	.drum svg { width: 85%; }
	.drum em { display: block; font-size: min(1rem, 4vw); line-height: 1.25; }
	/* On the smallest phones, keep the washing clear of the words. */
	@media (max-width: 24rem) { .drum svg { width: 70%; } }

	@media (prefers-reduced-motion: no-preference) {
		.clock path { transition: rotate 0.5s cubic-bezier(0.3, 1.6, 0.6, 1); }
	}
</style>
