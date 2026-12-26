<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import Drawer from '$lib/components/Drawer.svelte';
	import ToastNotification, {
		toast,
		type ToastNotificationProps,
		type ToastOptions
	} from '$lib/components/ToastNotification.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/toastnotification')!;

	interface Appliance {
		/** The lines of its picture, on a 48 by 48 square. */
		drawing: string;
		name: string;
		says: string[];
		options?: ToastOptions;
	}

	const appliances: Appliance[] = [
		{ drawing: 'M15 6h18a2 2 0 0 1 2 2v31a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM13 18h22M17 11v3M17 22v6', name: 'Fridge', says: ['That’s four times you’ve opened me. Nothing has changed.', 'Five.', 'I’ve started counting the cheese.'] },
		{ drawing: 'M12 7h24a2 2 0 0 1 2 2v30a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM10 15h28M14 11h6M33 11h.01M33 28a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15.5 29c3-2 5 2 8.5 0s5 2 8.5 0', name: 'Washing machine', says: ['I finished three days ago.', 'They’re damp again.'], options: { kind: 'success' } },
		{ drawing: 'M10 19h28a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V22a3 3 0 0 1 3-3ZM14 19v-6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v6M33 25h4M36.5 32a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM12 38v3M36 38v3', name: 'Toaster', says: ['Somebody’s put a crumpet in. I wasn’t asked.', 'It’s stuck. I did say.'], options: { kind: 'warning' } },
		{
			drawing: 'M15 17h17l4 22H12ZM17 17c0-5 13-5 13 0M23.5 13v-3M14 23l-7-3 3 10 3 1M33 20c8-3 10 4 8 9-1 3-3 5-6 5',
			name: 'Kettle',
			says: ['You boiled me an hour ago, then walked off.'],
			options: { action: { label: 'Boil again', onclick: () => toast('Boiling. See you in an hour.') } }
		},
		{
			drawing: 'M40 24a16 16 0 1 1-32 0 16 16 0 0 1 32 0ZM9 19h30M27 29a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 13.5h6',
			name: 'Robot vacuum',
			says: ['I’m under the sofa. It’s nice here.'],
			options: { kind: 'warning', action: { label: 'Rescue it', onclick: () => toast('It’s gone back under.') } }
		},
		{ drawing: 'M37 26a13 13 0 1 1-26 0 13 13 0 0 1 26 0ZM28 26a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 26h.01M32 26h.01M24 18h.01M24 34h.01M8 11c-3 3-4 6-4 9M40 11c3 3 4 6 4 9', name: 'Smoke alarm', says: ['Dinner’s ready.', 'Pudding’s ready.'], options: { kind: 'error' } }
	];

	const food = {
		cheese: 'M6 27 30 11c7 2 11 8 12 16v11H6ZM6 27h36M14 33h.01M31 21a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM32 33a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
		carrot: 'M30 18c-4-4-9-2-11 3L8 40l19-11c5-2 7-7 3-11ZM30 18c0-5 3-9 7-10M30 18c5 0 9-3 10-7M20 24l4 4M15 31l3 3',
		pudding: 'M13 34l4-17c1-3 13-3 14 0l4 17M7 34h34c-1 4-4 6-8 6H15c-4 0-7-2-8-6ZM16 21c3 3 5-1 8 1s5 1 8-1',
		spoon: 'M24 22c-4 0-6-4-6-8s2-8 6-8 6 4 6 8-2 8-6 8ZM24 22v20'
	};

	const timesSpoken: Record<string, number> = {};

	function speak({ name, says, options }: Appliance) {
		const times = timesSpoken[name] ?? 0;
		timesSpoken[name] = times + 1;
		toast(says[times % says.length], options);
	}

	let fridgeOpen = $state(false);
	let eaten = $state(false);

	function eat() {
		eaten = true;
		toast('You ate it. The label said “Malcolm”.', {
			action: { label: 'Put it back', onclick: () => (eaten = false) }
		});
	}

	type Position = NonNullable<ToastNotificationProps['position']>;
	const corners: Position[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
	let position = $state<Position>('bottom-right');
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

{#snippet picture(lines: string)}
	<svg viewBox="0 0 48 48" aria-hidden="true"><path d={lines} /></svg>
{/snippet}

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Notifications', 'Popover', 'A11y', 'Zero deps']}
	codeExplanation="The messages are in a popover, so the browser draws them on top of everything. An open dialog switches off whatever is outside it, so the popover moves into the dialog, and back out when it shuts. Each message has a timer that stops while somebody's reading it or looking at another tab."
>
	{#snippet demo()}
		<div class="tn-demo">
			<section class="tn-paper">
				<h3>Everything in the house is smart now</h3>
				<p>Press one to hear from it. Rest on its message, and it waits for you.</p>
				<div class="tn-house">
					{#each appliances as appliance (appliance.name)}
						<button type="button" onclick={() => speak(appliance)}>
							{@render picture(appliance.drawing)}
							{appliance.name}
						</button>
					{/each}
				</div>
				<button type="button" class="tn-all" onclick={() => appliances.forEach(speak)}>Connect them all to the Wi-Fi</button>
			</section>

			<section>
				<h3>With a dialog open</h3>
				<p>You can still see the message, and press its button.</p>
				<button type="button" onclick={() => (fridgeOpen = true)}>Open the fridge</button>
			</section>

			<section>
				<h3>Pick a corner</h3>
				<div class="tn-corners">
					{#each corners as corner (corner)}
						<button
							type="button"
							aria-pressed={position === corner}
							onclick={() => {
								position = corner;
								toast('The view’s better from here.');
							}}>{corner}</button
						>
					{/each}
				</div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<h3><code>toast(message, options)</code></h3>
		<table>
			<thead>
				<tr><th>Option</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>kind</code></td>
					<td><code>'info' | 'success' | 'warning' | 'error'</code></td>
					<td><code>'info'</code></td>
					<td>Its colour and icon. An error also interrupts a screen reader.</td>
				</tr>
				<tr>
					<td><code>action</code></td>
					<td><code>{'{ label: string; onclick: () => void }'}</code></td>
					<td>—</td>
					<td>A button, such as Undo. Pressing it closes the message too.</td>
				</tr>
				<tr>
					<td><code>seconds</code></td>
					<td><code>number</code></td>
					<td><code>5</code>, or more for a long message</td>
					<td>How long it stays. 0 means until somebody closes it, and so do errors and anything with a button.</td>
				</tr>
			</tbody>
		</table>
		<p>It gives you back a function that takes the message away.</p>

		<h3><code>&lt;ToastNotification /&gt;</code></h3>
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>position</code></td>
					<td><code>'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'</code></td>
					<td><code>'top-right'</code></td>
					<td>Which corner they go in.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<Drawer bind:open={fridgeOpen} ariaLabel="The fridge">
	<div class="tn-fridge">
		<h2>The fridge</h2>
		<div class="tn-shelf">
			{#each [food.cheese, food.carrot, eaten ? food.spoon : food.pudding] as lines (lines)}
				{@render picture(lines)}
			{/each}
		</div>
		<p>{eaten ? 'Half a cheese, a carrot and a clean spoon.' : 'Half a cheese, a carrot and somebody’s pudding.'}</p>
		<button type="button" onclick={eat} disabled={eaten}>Eat the pudding</button>
		<button type="button" onclick={() => (fridgeOpen = false)}>Shut the door</button>
	</div>
</Drawer>

<ToastNotification {position} />

<style>
	.tn-demo,
	.tn-fridge {
		display: grid;
		gap: 2.5rem;
	}
	.tn-fridge {
		gap: 1rem;
		padding: 1.5rem;
	}
	.tn-demo h3,
	.tn-fridge h2 {
		margin: 0 0 0.5rem;
		font: 400 clamp(1.5rem, 5vw, 2rem) / 1.15 Georgia, serif;
		text-transform: none;
	}
	.tn-demo p,
	.tn-fridge p {
		margin: 0 0 1rem;
	}
	/* A sheet of paper, on a light page or a dark one. */
	.tn-paper {
		padding: clamp(1.25rem, 5vw, 3rem);
		border-radius: var(--r-2);
		background: #fbf7ee;
		color: #10151f;
	}
	.tn-paper button {
		border-color: #10151f40;
		background: none;
		color: #10151f;
	}
	.tn-paper .tn-all {
		border-color: #10151f;
		background: #10151f;
		color: #f4f1ea;
	}

	svg {
		width: 4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tn-shelf {
		display: flex;
		gap: 1.5rem;
		border-bottom: 1px solid; /* The shelf. */
	}

	button {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	button[aria-pressed='true'],
	.tn-all {
		border-color: var(--fg-1);
		background: var(--fg-1);
		color: var(--surface);
	}

	.tn-house {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(8rem, 100%), 1fr));
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}
	.tn-house button {
		padding: 1.25rem 0.5rem;
	}
	.tn-house svg {
		display: block;
		margin: 0 auto 0.5rem;
		transition: stroke 0.2s;
	}
	@media (hover: hover) {
		.tn-house button:hover {
			border-color: #a87b2d;
		}
		.tn-house button:hover svg {
			stroke: #a87b2d;
		}
	}
	.tn-corners {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
</style>
