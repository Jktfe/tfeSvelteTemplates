<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import PinInput from '$lib/components/PinInput.svelte';

	const shell = catalogShellPropsForSlug('/pininput')!;

	const secret = '482913';
	let code = $state('');
	let wrong = $state('');
	let open = $state(false);
	let tries = $state(0);
	let copied = $state('');
	let gran: HTMLElement;

	const refusals = ['Nice try.', 'The tin is not impressed.', 'Gran has been told.', 'It’s in the text message. Look up.'];

	function unlock(attempt: string) {
		open = attempt === secret;
		wrong = open ? '' : refusals[tries++ % refusals.length];
	}
	function shut() {
		code = wrong = '';
		open = false;
		gran.querySelector('input')?.focus(); // This button is about to go, so take the keyboard back to the box.
	}
	async function copy() {
		try {
			await navigator.clipboard.writeText('482 913');
			copied = 'Copied. Now paste it below.';
		} catch {
			copied = 'Your browser said no. You’ll have to type it.';
		}
	}

	let invite = $state('');
	let sent = $state('');
	function send(event: SubmitEvent) {
		event.preventDefault();
		sent = `${new FormData(event.currentTarget as HTMLFormElement).get('invite')} is on the list. Bring a mouse.`;
	}

	const codeExplanation =
		'There’s only one text box, and the squares are drawn behind it. The gaps between its letters are just wide enough to put each one in its own square. So the browser still does the typing, pasting and undoing, and a phone sees an ordinary box that it can fill in from a text message.';
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Forms', 'Phones', 'Keyboard', 'Zero-dep']} {codeExplanation}>
	{#snippet demo()}
		<div class="demo">
			<section class="gran" bind:this={gran}>
				<div class="text-message">
					<strong>Gran</strong>
					<p>The code for the biscuit tin is 482 913. Do not tell your brother.</p>
				</div>
				<div class="copy">
					<button onclick={copy}>Copy the code</button>
					<span role="status">{copied}</span>
				</div>

				<div class={['tin', { open, no: wrong }]} aria-hidden="true">
					<div class="lid">Biscuits</div>
					<!-- A reel of thread, some scissors and a needle. -->
					<svg class="inside" viewBox="0 0 144 48"><path d="M12 6h26M12 42h26M16 6v36M34 6v36M16 13l18 4M16 20l18 4M16 27l18 4M16 34l18 4M34 38q14 6 20-6M62 6l20 27M88 6L68 33M69 38a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM93 38a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM106 46l20-34q5-4 3 3ZM125 16l2-3M127 14q14 4 6 14t0 16" /></svg>
					<div class="body">{#if !open}<svg viewBox="0 0 48 48"><path d="M10 21h28v21H10zM16 21v-6a8 8 0 0 1 16 0v6M24 29v6" /></svg>{/if}</div>
				</div>

				<PinInput bind:value={code} label="Gran’s code" error={wrong} onComplete={unlock} readonly={open} />
				<p class="verdict" role="status">{open ? 'It’s sewing. It’s always sewing.' : ''}</p>
				{#if open}<button onclick={shut}>Put the lid back on</button>{/if}
			</section>

			<form onsubmit={send} onreset={() => (sent = '')}>
				<PinInput bind:value={invite} label="Your invitation to the cat’s birthday, such as MEOW2DAY" length={8} letters name="invite" required />
				<div class="copy">
					<button>I’m coming</button>
					<button type="reset">Start again</button>
				</div>
				<p class="verdict" role="status">{sent}</p>
			</form>

			<PinInput value="12" length={4} label="Locker four belongs to the goose" disabled />
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>label</code></td><td><code>string</code></td><td>Required</td><td>What to type. Everybody sees it.</td></tr>
				<tr><td><code>value</code></td><td><code>string</code></td><td><code>''</code></td><td>The code so far. Use <code>bind:value</code>.</td></tr>
				<tr><td><code>length</code></td><td><code>number</code></td><td><code>6</code></td><td>How many characters are in the code.</td></tr>
				<tr><td><code>letters</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Set this for codes with letters in them too.</td></tr>
				<tr><td><code>error</code></td><td><code>string</code></td><td><code>''</code></td><td>What’s wrong with the code. Screen readers say it as soon as it appears.</td></tr>
				<tr><td><code>onComplete</code></td><td><code>(code: string) =&gt; void</code></td><td>None</td><td>Runs each time somebody finishes a code.</td></tr>
				<tr><td>anything else</td><td></td><td></td><td>Goes to the text box, such as <code>name</code>, <code>required</code> or <code>disabled</code>.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.demo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem; max-width: 26rem; margin-inline: auto; }
	.text-message { width: fit-content; max-width: 85%; padding: 0.75rem 1rem; border: 1px solid #d8cfbd; border-radius: 1.25rem 1.25rem 1.25rem 0.25rem; background: #fbf7ee; color: #10151f; }
	.text-message p { margin: 0.25rem 0 0; }
	.copy { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-top: 1rem; }
	button { min-height: 44px; padding: 0.5rem 1.25rem; border: 1px solid currentColor; border-radius: 99px; background: transparent; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
	button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
	.verdict { min-height: 1.5em; margin: 0.75rem 0; font: italic 1.125rem/1.5 Georgia, serif; }

	.tin { position: relative; width: 12rem; height: 9rem; margin: 3.5rem auto 2rem; forced-color-adjust: none; }
	.lid, .body, .inside { position: absolute; inset-inline: 0; display: grid; place-items: center; }
	.lid { top: 2rem; z-index: 1; height: 2rem; border: 1px solid #a87b2d; border-radius: 0.5rem 0.5rem 0.2rem 0.2rem; background: #10151f; color: #d9b45b; font: italic 1.125rem Georgia, serif; transition: transform 0.6s cubic-bezier(0.3, 1.6, 0.6, 1); }
	.body { bottom: 0; height: 5.25rem; margin-inline: 0.4rem; border: 1px solid #a87b2d; border-radius: 0 0 0.75rem 0.75rem; background: #10151f; }
	.tin svg { fill: none; stroke: #d9b45b; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
	.body svg { width: 2.5rem; }
	.tin .inside { top: 2.25rem; width: 9rem; margin-inline: auto; stroke: #a87b2d; transition: transform 0.6s 0.15s cubic-bezier(0.3, 1.6, 0.6, 1); }
	.open .lid { transform: translate(1rem, -3.6rem) rotate(14deg); }
	.open .inside { transform: translateY(-1.25rem); }
	.no { animation: no 0.4s; }
	@keyframes no { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
	@media (prefers-reduced-motion: reduce) {
		.lid, .inside { transition: none; }
		.no { animation: none; }
	}
</style>
