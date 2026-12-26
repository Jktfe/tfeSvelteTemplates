<script lang="ts">
	import { asset } from '$app/paths';
	import MorphingDialog from '$lib/components/MorphingDialog.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/morphingdialog')!;

	interface Door {
		color: string;
		title: string;
		words: string;
		number?: string;
		/** A photograph of who's in, or… */
		inside?: string;
		/** …another door. */
		behind?: Door;
	}

	const doors: Door[] = [
		{ color: '#8c2f39', inside: 'food-bread', title: 'A very small party', words: 'It started at nine. Somebody brought a whole loaf.' },
		{ color: '#3d5a80', inside: 'goose', title: 'A goose', words: 'It pays its rent on time. Nobody asks how.' },
		{ color: '#2f6f5e', inside: 'kettle', title: 'Someone practising the whistle', words: 'Day 412. The neighbours have started to hum along.' },
		{
			color: '#7a5a16', title: 'Another door', words: 'Please don’t open that one.',
			behind: {
				number: '4½', color: '#10151f', title: 'A smaller door', words: 'We did ask nicely.',
				behind: { number: '4¾', color: '#3d5a80', inside: 'duck', title: 'The lodger', words: 'It would like some privacy.' }
			}
		}
	];

	const exhibits = [
		{ photo: 'boots', title: 'A row of boots', short: 'Still a bit warm.', story: 'Last seen walking into a pond in 1987. They send a postcard every spring.' },
		{ photo: 'lamp', title: 'A reading lamp', short: 'Has never read a thing.', story: 'Nobody has the heart to tell Malcolm.' },
		{ photo: 'key', title: 'A key', short: 'We don’t know what it opens.', story: 'We’ve tried every door in the building. One of them is now a wall.' },
		{ photo: 'scissors', title: 'The good scissors', short: 'You know the ones.', story: 'Every house has a pair. Please put them back in the drawer when you’ve finished looking.' },
		{ photo: 'clock', title: 'The kitchen clock', short: 'Ten minutes fast.', story: 'Somebody did it on purpose, years ago, and everyone now takes ten minutes off.' },
		{ photo: 'headphones', title: 'Headphones, and a tape', short: 'The tape says “DO NOT TAPE OVER”.', story: 'Somebody taped over it. It’s forty minutes of snooker, and it’s rather good.' }
	];

	const photo = (name: string) => asset(`/img/photos/${name}.webp`);

	let confirmOpen = $state(false);
	let confirmAnswer = $state('');

	/** Safari can leave a card half hidden when someone reaches it with Tab. */
	function showAll(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key === 'Tab') event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function answer(choice: string) {
		confirmAnswer = choice;
		confirmOpen = false;
	}

	const codeExplanation =
		'The dialog is a native <dialog>, so the browser handles focus, Esc and the backdrop. For the movement, the browser takes a picture of the button, opens the dialog, and moves one into the other. Closing does the same in reverse. The button also has a command of its own, so newer browsers can open the dialog before our JavaScript arrives.';
</script>

<svelte:head>
	<title>MorphingDialog — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Click something and watch it grow into a dialog. A native dialog and View Transitions, for Svelte 5."
	/>
</svelte:head>

{#snippet door({ color, inside, title, words, behind }: Door, number: string)}
	<MorphingDialog label={title}>
		{#snippet trigger(props)}
			<button type="button" class="md-door" style:background-color={color} {...props}>
				<span class="md-spoken">Number</span>
				<span class="md-number">{number}</span>
				<span class="md-letterbox"></span>
				<span class="md-knob"></span>
			</button>
		{/snippet}

		<div class="md-inside">
			<div class="md-room" style:border-color={color}>
				{#if behind}{@render door(behind, behind.number!)}{:else}<img src={photo(inside!)} alt="" loading="lazy" />{/if}
			</div>
			<h2>{title}</h2>
			<p>{words}</p>
		</div>
	</MorphingDialog>
{/snippet}

<ComponentPageShell
	{...shell.props}
	{codeExplanation}
	tags={['Svelte 5', 'Modal', 'View Transitions', 'Native dialog', 'A11y']}
>
	{#snippet demo()}
		<div class="md-demo">
			<section>
				<h3>Knock on a door</h3>
				<div class="md-street">
					{#each doors as home, i (home.title)}{@render door(home, `${i + 1}`)}{/each}
				</div>
			</section>

			<section>
				<h3>The museum of ordinary things</h3>
				<p class="md-hint">Swipe or scroll the row, then press something to read its label.</p>
				<ul class="md-shelf" role="list">
					{#each exhibits as { photo: name, title, short, story } (title)}
						<li>
							<MorphingDialog label={title}>
								{#snippet trigger(props)}
									<button type="button" class="md-exhibit" onkeyup={showAll} {...props}>
										<span class="md-plinth"><img src={photo(name)} alt="" loading="lazy" /></span>
										<strong>{title}</strong>
										<span>{short}</span>
									</button>
								{/snippet}

								<div class="md-inside">
									<div class="md-room"><img src={photo(name)} alt="" loading="lazy" /></div>
									<h2>{title}</h2>
									<p>{story}</p>
								</div>
							</MorphingDialog>
						</li>
					{/each}
				</ul>
			</section>

			<section>
				<h3>A serious question</h3>
				<div class="md-row md-narrow">
					<MorphingDialog bind:open={confirmOpen} label="Are you sure?">
						{#snippet trigger(props)}
							<button type="button" class="md-button md-biscuit" {...props}>Eat the last biscuit</button>
						{/snippet}

						<div class="md-inside">
							<svg class="md-big" viewBox="0 0 48 48" aria-hidden="true">
								<path d="M24 7a17 17 0 1 0 0 34 17 17 0 1 0 0-34M17 17v.1M29 15v.1M22 26v.1M32 27v.1M16 30v.1M27 34v.1M24 20v.1" />
							</svg>
							<h2>Are you sure?</h2>
							<p>Someone will ask who did it.</p>
							<div class="md-actions">
								<button type="button" class="md-button md-quiet" onclick={() => answer('You left it. A hero.')}>Leave it</button>
								<button type="button" class="md-button md-biscuit" onclick={() => answer('It was delicious. It was you.')}>Eat it</button>
							</div>
						</div>
					</MorphingDialog>
					<p role="status">{confirmAnswer}</p>
				</div>
			</section>

			<section>
				<h3>Any shape you like</h3>
				<div class="md-narrow">
					<MorphingDialog label="You pressed it.">
						{#snippet trigger(props)}
							<button type="button" class="md-red" {...props}>Do not press</button>
						{/snippet}

						<div class="md-inside md-pressed">
							<h2>You pressed it.</h2>
							<p>Nothing happened here. We can’t speak for Norway.</p>
						</div>
					</MorphingDialog>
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
				<tr><td><code>label</code></td><td><code>string</code></td><td>Required</td><td>What screen readers call the dialog.</td></tr>
				<tr><td><code>trigger</code></td><td><code>Snippet</code></td><td>Required</td><td>What people press. Put the props it’s given onto a <code>&lt;button&gt;</code>.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>Required</td><td>What’s in the dialog.</td></tr>
				<tr><td><code>open</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Opens and closes it from your own code, with <code>bind:open</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.md-demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		color: var(--fg-1);
	}
	.md-demo h3 {
		margin: 0 0 1rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}

	/* A row of front doors, on a painted wall with a brass rail at the foot. */
	.md-street {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		justify-items: center;
		padding: 2rem 0.5rem 0;
		border-bottom: 3px solid #a87b2d;
		background: #ece5d6;
	}
	.md-door {
		display: block;
		position: relative;
		width: min(6.5rem, 17vw); /* So the whole street fits on a phone. */
		aspect-ratio: 3 / 5;
		padding: 0;
		border: 0.3rem solid #fbf7ee;
		border-bottom: 0;
		border-radius: 0.5rem 0.5rem 0 0;
		/* Two panels, pressed into the wood. */
		background-image: linear-gradient(#0003, #0003), linear-gradient(#0003, #0003);
		background-repeat: no-repeat;
		background-position: 50% 14%, 50% 86%;
		background-size: 66% 32%, 66% 32%;
		cursor: pointer;
	}
	.md-number {
		position: absolute;
		inset: 20% 0 auto;
		color: #f4f1ea;
		font: 400 1.5rem Georgia, serif;
		line-height: 1;
		text-align: center;
	}
	.md-letterbox {
		position: absolute;
		left: 32%;
		top: 49%;
		width: 36%;
		height: 0.4rem;
		border-radius: 0.2rem;
		background: #d9b45b;
	}
	.md-knob {
		position: absolute;
		right: 0.3rem;
		top: 52%;
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		background: #d9b45b;
	}
	.md-spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	/* A door behind a door is a bit smaller. */
	.md-room .md-door { width: 5.5rem; }
	.md-narrow { --dialog-width: 26rem; }

	/* A row that scrolls. The browser does the flicking, and stops neatly on a card. */
	.md-hint {
		margin: 0 0 1rem;
	}
	.md-shelf {
		display: flex;
		gap: 1rem;
		margin: 0 -0.5rem;
		padding: 0.5rem 0.5rem 1rem; /* Room for the focus ring, which would be cut off. */
		overflow-x: auto;
		overscroll-behavior-x: contain; /* Swiping past the end shouldn't go Back a page. */
		scroll-snap-type: x proximity;
		scroll-padding: 0.5rem;
		list-style: none;
	}
	.md-shelf li {
		display: grid; /* So every card is as tall as the tallest. */
		flex: none;
		scroll-snap-align: start;
	}
	.md-exhibit {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		width: min(12rem, 80vw); /* So a card still fits when the text is large. */
		height: 100%;
		padding: 0.75rem;
		border: 1px solid var(--border-strong);
		border-radius: 0.75rem;
		background: var(--surface);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.md-plinth {
		display: block;
		height: 9rem;
		margin-bottom: 0.5rem;
	}
	.md-plinth img,
	.md-room img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.md-exhibit strong {
		font: 400 1.125rem/1.3 Georgia, serif;
	}

	.md-inside {
		text-align: center;
	}
	.md-room {
		display: grid;
		place-items: center;
		height: 13rem;
		margin: 2.5rem 0 1.25rem; /* Room for the close button. */
		border: 0.5rem solid #fbf7ee;
		overflow: hidden;
		background: #ece5d6;
	}
	/* The whole photograph, on a paper mount, in a frame that grows with its width. */
	.md-room:has(> img) {
		position: relative;
		height: auto;
		min-height: 13rem;
		aspect-ratio: 16 / 9;
		width: 100%; /* Or the shortest height would push it wider than a small phone. */
		box-sizing: border-box;
	}
	.md-room > img {
		position: absolute;
		inset: 0;
		object-fit: contain;
	}
	.md-big {
		width: 5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.md-inside h2 {
		margin: 0 0 0.5rem;
		font: 400 1.75rem/1.2 Georgia, serif;
		text-transform: none;
	}
	.md-inside p {
		margin: 0;
		line-height: 1.6;
	}
	.md-pressed {
		padding: 5rem 1rem;
	}

	.md-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
	}
	.md-row p {
		margin: 0;
	}
	.md-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}
	.md-button {
		padding: 0.625rem 1.25rem;
		border: 2px solid transparent;
		border-radius: 2rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.md-biscuit {
		background: #10151f;
		color: #f4f1ea;
	}
	.md-quiet {
		border-color: currentColor;
		background: none;
		color: inherit;
	}

	.md-red {
		width: 9rem;
		height: 9rem;
		border: 0.25rem solid #d9b45b;
		border-radius: 50%;
		background: #8c2f39;
		box-shadow: 0 0 0 0.375rem #10151f;
		color: #f4f1ea;
		font: inherit;
		font-size: 1.125rem;
		font-weight: 700;
		cursor: pointer;
	}
	.md-door:focus-visible,
	.md-exhibit:focus-visible,
	.md-button:focus-visible,
	.md-red:focus-visible {
		outline: 3px solid #a87b2d;
		outline-offset: 3px;
	}
</style>
