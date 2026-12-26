<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import Countdown from '$lib/components/Countdown.svelte';

	const shell = catalogShellPropsForSlug('/countdown')!;

	const soon = (seconds: number) => Date.now() + seconds * 1000;

	let toast = $state(soon(10));
	let popped = $state(false);
	let slices = $state(0);
	let dinner = $state(soon(60));

	/** The next time it's five o'clock on a Friday, wherever you are. */
	function nextFriday() {
		const now = new Date();
		const five = (day: number) => new Date(now.getFullYear(), now.getMonth(), day, 17);
		const friday = now.getDate() + ((12 - now.getDay()) % 7);
		return five(friday) > now ? five(friday) : five(friday + 7);
	}

	function moreToast() {
		popped = false;
		toast = soon(10);
	}

	const codeExplanation =
		'Each card shows a number, with three flaps lying on top of it. When the number changes, Svelte draws a new card and CSS plays the flip: the top of the old number falls, then the bottom of the new one lands. The time left always comes from the real clock, so it stays right even if the laptop has been asleep.';
</script>

<svelte:head>
	<title>Countdown — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'CSS animation', 'Time', 'Flip clock']} {codeExplanation}>
	{#snippet demo()}
		<div class="cdd">
			<section class="kitchen">
				<h3>Toast</h3>
				<div class={['toaster', { popped }]} aria-hidden="true">
					<div class="slice"></div>
					<div class="body"></div>
				</div>
				<div class="wait">
					<Countdown
						to={toast}
						units={['seconds']}
						ondone={() => {
							popped = true;
							slices++;
						}}
					>
						<p class="ready">Ding! {slices === 1 ? 'Breakfast.' : slices === 2 ? 'Second breakfast.' : `That's ${slices} slices.`}</p>
					</Countdown>
				</div>
				<button type="button" onclick={moreToast}>{popped ? 'More toast' : 'Start again'}</button>
			</section>

			<section>
				<h3>Until Friday, five o'clock</h3>
				<Countdown to={nextFriday()}>
					<p class="ready">Close the laptop.</p>
				</Countdown>
			</section>

			<section class="cat">
				<h3>Until the cat is starving again</h3>
				<Countdown to={dinner} units={['minutes', 'seconds']} ondone={() => (dinner = soon(60))} />
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>to</code></td><td><code>Date | number | string</code></td><td>required</td><td>The moment to count down to.</td></tr>
				<tr><td><code>units</code></td><td><code>CountdownUnit[]</code></td><td>all four</td><td>Any of <code>'days'</code>, <code>'hours'</code>, <code>'minutes'</code> and <code>'seconds'</code>, biggest first.</td></tr>
				<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>What to show when the time comes. Without it, the clock stays at zero.</td></tr>
				<tr><td><code>ondone</code></td><td><code>() =&gt; void</code></td><td>—</td><td>Called when the time comes.</td></tr>
				<tr><td><code>--countdown-size</code></td><td>CSS</td><td><code>3.5rem</code>, or less on a phone</td><td>The size of the numbers.</td></tr>
				<tr><td><code>--countdown-card</code>, <code>--countdown-digits</code></td><td>CSS</td><td><code>#3f3f46</code>, <code>#fafafa</code></td><td>The colours of the cards and their numbers.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.cdd {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 3rem;
		color: var(--fg-1);
	}

	h3 {
		margin: 0 0 1rem;
		font: 400 1.5rem/1.25 Georgia, serif;
	}

	.kitchen {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.5rem 1rem;
		border: 1px solid #d8cfbd;
		border-radius: 0.5rem;
		background: #fbf7ee;
		color: #10151f;
		--countdown-size: 5rem;
		--countdown-card: #10151f;
	}
	.kitchen h3 {
		margin: 0;
	}

	.toaster {
		position: relative;
		width: 11rem;
		height: 11rem;
	}
	.body {
		position: absolute;
		inset: 45% 0 0;
		border: 1.5px solid #a87b2d;
		border-radius: 1.5rem 1.5rem 0.5rem 0.5rem;
		background: #10151f;
	}
	/* Its fine gold trim. */
	.body::before {
		content: '';
		position: absolute;
		inset: 1rem 1.25rem;
		border: 1px solid #d9b45b;
		border-radius: 0.75rem 0.75rem 0.25rem 0.25rem;
	}
	/* The little lever on the side. */
	.body::after {
		content: '';
		position: absolute;
		right: -0.9rem;
		top: 60%;
		width: 1.4rem;
		height: 0.7rem;
		border: 1.5px solid #a87b2d;
		border-radius: 0.35rem;
		background: #10151f;
		transition: top 0.2s;
	}
	.slice {
		position: absolute;
		left: 20%;
		top: 38%;
		width: 60%;
		height: 58%;
		box-sizing: border-box;
		border: 1.5px solid #a87b2d;
		border-radius: 1.75rem 1.75rem 0.4rem 0.4rem;
		background: #ecd9ae;
		box-shadow: inset 0 0 0 0.35rem #fbf7ee, inset 0 0 0 calc(0.35rem + 1px) #a87b2d;
	}
	.popped .slice {
		top: 4%;
	}
	.popped .body::after {
		top: 20%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.popped .slice {
			animation: pop 0.6s cubic-bezier(0.2, 0.8, 0.3, 1);
		}
	}
	@keyframes pop {
		from {
			top: 38%;
		}
		45% {
			top: -22%;
			rotate: 8deg;
		}
	}

	/* The same height all the time, so nothing jumps when the toast is ready. */
	.wait {
		display: grid;
		place-items: center;
		min-height: 9.5rem;
	}

	.ready {
		margin: 0;
		font: italic 1.75rem/1.3 Georgia, serif;
		text-align: center;
	}

	.kitchen button {
		padding: 0.625rem 1.25rem;
		border: 1px solid;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.cat {
		--countdown-card: #7a5c18; /* Dark gold, so the white numbers are easy to read. */
	}
</style>
