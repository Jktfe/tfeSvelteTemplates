<script lang="ts">
	import { asset } from '$app/paths';
	import { tick } from 'svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Stepper from '$lib/components/Stepper.svelte';

	const shell = catalogShellPropsForSlug('/stepper')!;

	// lines and gold are the two halves of each drawing. There's one gold thing in every picture.
	const plan = [
		{
			name: 'Hide the carrier',
			text: 'The cat is asleep. The carrier is under the stairs. So far, so good.',
			button: 'Hide it',
			lines: 'M10 88h140M22 88V76h16V64h16V52h16V40h16V28h16V16h36M50 88 138 24',
			gold: 'M98 66h36a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H98a2 2 0 0 1-2-2V68a2 2 0 0 1 2-2ZM110 66v-3a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M119 88V72h13v16M123.3 72v16M127.7 72v16M101 72h12M101 76h12'
		},
		{
			name: 'Act normal',
			text: 'Do not look at the cat. Do not say “V‑E‑T”.',
			button: 'Whistle casually',
			lines: 'M49 66l1-12 8 5h9l8-5 1 12c0 9-6 14-14 14s-13-5-13-14ZM66 66c1 1.5 3.5 1.5 4.5 0M61.5 71h2l-1 1.2ZM38 69l9 1M38 76l9-2M77 59c6-9 13-12 20-12 16 0 26 12 26 25 0 9-6 13-14 13H62M123 74c3 9-3 14-14 14H84c-6 0-6-6 0-6h12M44 84c-8 1-8 8 0 8h84c8 0 8-6 2-8',
			gold: 'M59.2 66a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0ZM57 66h.01M128 33V16l12-4v17M128 21l12-4M128 33a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM140 29a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
		},
		{
			name: 'Find the cat',
			text: 'Not under the bed. Not in the wardrobe. On top of the wardrobe.',
			button: 'Fetch a chair',
			lines: 'M10 88h140M58 34h46v51H58ZM55 30h52v4H55ZM81 34v51M77 57v6M85 57v6M61 85v3M101 85v3M71 19l1-10 6 4h6l6-4 1 10c0 7-4 11-10 11s-10-4-10-11ZM91 18c8 0 14 5 15 12M106 28c8 1 9 6 8 12s0 10 5 10M13 78l12-12 6 6-12 12ZM25 66l1-8 12 12-7 2',
			gold: 'M78.9 20a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0ZM85.9 20a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0ZM29 55 66 14M41 67l13-15M35 60l8-9M48 46l8-9'
		},
		{
			name: 'Cat in carrier',
			text: 'Four legs go in. Somehow, six come out.',
			button: 'Close the door, quickly',
			lines: 'M10 88h140M56 44h48a3 3 0 0 1 3 3v38a3 3 0 0 1-3 3H56a3 3 0 0 1-3-3V47a3 3 0 0 1 3-3ZM66 88V52h28v36M73 52v36M80 52v36M87 52v36M60 44V27c0-6 10-6 10 0v17M63.5 25v3M66.5 25v3M88 44V21c0-6 10-6 10 0v23M91.5 19v3M94.5 19v3M53 52H36c-6 0-6 9 0 9h17M34 55h3M34 58h3M53 69H42c-6 0-6 9 0 9h11M40 72h3M40 75h3M107 49h13c6 0 6 9 0 9h-13M119 52h3M119 55h3M107 67h19c6 0 6 9 0 9h-19M125 70h3M125 73h3',
			gold: 'M78.4 64a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0ZM85.4 64a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0Z'
		},
		{
			name: 'Apologise',
			text: 'Say it with fish.',
			button: 'Offer the fish',
			lines: 'M10 88h140M40 36V23l7 5h8l7-5v13c0 8-4 12-11 12s-11-4-11-12ZM42 45c-10 9-15 23-12 37 1 4 4 6 8 6h26c4 0 7-2 8-6 3-14-2-28-12-37M72 82c10 3 17-1 15-10-1-4 1-7 4-7M98 84h48M103 84c1 3 4 4 8 4h22c4 0 7-1 8-4',
			gold: 'M105 76c5-8 18-9 25-1l9-5c-1 4-1 8 0 12l-9-5c-7 7-20 7-25-1ZM111 75h.01M117 71c2 2 2 8 0 10'
		}
	];
	let cat = $state(0);
	let whistled = $state(false);
	const scene = $derived(plan[cat]);
	let busted = $state(false);

	function next() {
		busted = false;
		// The first whistle always goes wrong.
		if (cat === 1 && !whistled) {
			whistled = busted = true;
			cat = 0;
		} else if (cat === plan.length) {
			whistled = false;
			cat = 0;
		} else {
			cat += 1;
		}
	}

	function goBack(to: number) {
		cat = to;
		busted = false;
	}

	const questions = ['Your cat', 'What’s wrong', 'Check'];
	let step = $state(0);
	let name = $state('');
	let trouble = $state('');
	let form: HTMLFormElement;

	/** Moves to a step, and takes the keyboard with it. */
	async function go(to: number) {
		step = to;
		await tick();
		form.querySelector<HTMLElement>('input, [tabindex="-1"]:not(button)')?.focus();
	}
	function submit(event: SubmitEvent) {
		event.preventDefault();
		go(step + 1);
	}

	const toast = ['Bread', 'Toaster', 'Wait', 'Butter', 'Drop it', 'Butter side down', 'Bread'];
	let slice = $state(3);

	const colours = ['#a87b2d', '#8c2f39', '#2f6f5e', '#3d5a80'];
	let colour = $state(colours[0]);

	const codeExplanation =
		'You keep one number, current. Everything before it is done, and everything after it is still to come, so going back is just a smaller number. The names are always there for screen readers. A container query hides them from view when there isn’t room, and shows the current one underneath instead.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Progress', 'Forms', 'Keyboard', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="cat">
				<h3>Getting the cat to the vet</h3>
				<Stepper steps={plan.map((item) => item.name)} current={cat} onSelect={goBack} label="Getting the cat to the vet" />
				<div class="scene">
					<div class="picture">
						<!-- The cat is always there, watching. That way the photo has loaded by the time you need it. -->
						<img src={asset('/img/photos/cat.webp')} alt="The cat, looking straight at you" class={{ watching: busted || !scene }} />
						{#if scene && !busted}
							<svg viewBox="0 0 160 96" aria-hidden="true"><path d={scene.lines} /><path class="gold" d={scene.gold} /></svg>
						{/if}
					</div>
					<p role="status">
						{#if busted}
							You never whistle. The cat knows. Start again.
						{:else}
							{scene?.text ?? 'The cat has been to the vet. The cat will remember this.'}
						{/if}
					</p>
					<button onclick={next}>{busted ? 'Hide it somewhere better' : (scene?.button ?? 'Same time next year')}</button>
				</div>
				<p class="hint">Press a step with a tick to go back to it.</p>
			</section>

			<section class="booking">
				<h3>In a real form</h3>
				<Stepper steps={questions} current={step} onSelect={go} label="Booking a visit" />
				<form bind:this={form} onsubmit={submit}>
					{#if step === 0}
						<label>What’s your cat called? <input bind:value={name} required /></label>
					{:else if step === 1}
						<label>What’s the matter? <input bind:value={trouble} required /></label>
					{:else if step === 2}
						<p tabindex="-1">{name}: {trouble}. Is that right?</p>
					{:else}
						<p tabindex="-1">Booked. Please don’t tell {name}.</p>
					{/if}
					{#if step < 3}<button>{step === 2 ? 'Book it' : 'Next'}</button>{/if}
				</form>
				<p class="hint">Enter goes to the next step, and your answers are still there when you go back.</p>
			</section>

			<section class="toast">
				<h3>Down the page</h3>
				<Stepper steps={['Cat hears the fridge', 'Cat arrives', 'Cat is given nothing', 'Cat writes to the council']} current={2} vertical label="A complaint" />
				<p class="hint">Without <code>onSelect</code>, the steps are only for reading.</p>
			</section>

			<section class="colours">
				<h3>Any colour, and lots of steps</h3>
				<div style:--stepper-color={colour}>
					<Stepper steps={toast} current={slice} onSelect={(i) => (slice = i)} label="Making toast" />
				</div>
				<div class="swatches">
					{#each colours as choice (choice)}
						<button aria-label="Use {choice}" aria-pressed={choice === colour} style:background={choice} onclick={() => (colour = choice)}></button>
					{/each}
					<button class="more" onclick={() => (slice = slice >= toast.length ? 0 : slice + 1)}>Next step</button>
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
				<tr><td><code>steps</code></td><td><code>string[]</code></td><td>Required</td><td>The name of each step, in order.</td></tr>
				<tr><td><code>current</code></td><td><code>number</code></td><td><code>0</code></td><td>Where you are, counting from 0. Use <code>steps.length</code> when everything is done.</td></tr>
				<tr><td><code>onSelect</code></td><td><code>(index: number) =&gt; void</code></td><td>None</td><td>Runs when someone presses a step they’ve reached. Without it, steps can’t be pressed.</td></tr>
				<tr><td><code>vertical</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Goes down the page instead of across it.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Progress'</code></td><td>What the steps are for. Screen readers say this.</td></tr>
				<tr><td><code>--stepper-color</code></td><td>CSS colour</td><td><code>#2563eb</code></td><td>The colour of finished steps and the current one. Any colour is safe.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo { --stepper-color: #a87b2d; display: grid; gap: 3.5rem; }
	/* The plan is made at night, whatever colour the page is. */
	.cat { --stepper-color: #d9b45b; padding: clamp(1.25rem, 5vw, 3rem); border-radius: var(--r-2); background: #10151f; color: #f4f1ea; }
	.cat :is(h3, .hint) { text-align: center; }
	section { min-width: 0; }
	h3 { margin: 0 0 1.5rem; font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif; text-transform: none; }
	.scene { display: grid; justify-items: center; gap: 0.75rem; margin-top: 1.5rem; text-align: center; }
	.scene p { margin: 0; min-height: 3em; }
	.scene p { font: 1.125rem / 1.5 Georgia, serif; text-wrap: balance; }
	/* Room for three lines, so the button stays put. */
	@media (max-width: 24rem) { .scene p { min-height: 4.5em; } }
	.picture { position: relative; display: grid; place-items: center; width: min(26rem, 100%); aspect-ratio: 5 / 3; }
	.picture svg { width: 100%; fill: none; stroke: currentColor; stroke-width: 0.7; stroke-linecap: round; stroke-linejoin: round; }
	.picture .gold { stroke: #d9b45b; }
	.picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; visibility: hidden; opacity: 0; mask: radial-gradient(closest-side, black 60%, transparent); }
	.picture img.watching { visibility: visible; opacity: 1; }
	@media (prefers-reduced-motion: no-preference) {
		.picture img.watching { transition: opacity 0.6s; }
	}
	.hint { margin: 1rem 0 0; font-size: 0.9rem; opacity: 0.8; }
	form { display: grid; gap: 1rem; justify-items: start; max-width: 26rem; margin: 1.5rem auto 0; }
	form p { margin: 0; overflow-wrap: anywhere; max-width: 100%; }
	label { display: grid; gap: 0.4rem; width: 100%; }
	input { box-sizing: border-box; width: 100%; padding: 0.6rem 0.75rem; border: 1px solid currentColor; border-radius: 0.5rem; background: transparent; color: inherit; font: inherit; font-size: 1rem; }
	section :is(.scene, form, .swatches) button { min-height: 44px; padding: 0.5rem 1.25rem; border: 1px solid currentColor; border-radius: 99px; background: transparent; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
	.swatches { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.5rem; }
	.swatches button:not(.more) { width: 44px; padding: 0; forced-color-adjust: none; }
	.swatches [aria-pressed='true'] { outline: 3px solid currentColor; outline-offset: 2px; }
	.scene button:focus-visible, form :focus-visible, .more:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
</style>
