<!--
  TerminalWindow — a little show: somebody types, and something answers.

  It never runs anything. It types out the lines you give it, and people can copy the commands.

  No dependencies beyond Svelte 5.
  Start with <TerminalWindow lines={[{ type: 'command', text: 'make tea' }, { type: 'output', text: 'Kettle on' }]} />
-->
<script lang="ts" module>
	export interface TerminalLine {
		/** A command is typed out. An output or an error appears all at once. */
		type: 'command' | 'output' | 'error';
		text: string;
	}

	export interface TerminalWindowProps {
		lines: TerminalLine[];
		/** The words at the top of the window. */
		title?: string;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	let { lines, title = 'Terminal' }: TerminalWindowProps = $props();

	// Everything can be read when it's still, so that's how it starts, and how it stays without JavaScript.
	let show = $state<'still' | 'waiting' | 'playing' | 'done'>('still');
	let said = $state('');
	let endedAt = 0;
	let list: HTMLElement;

	const commands = $derived(lines.filter((line) => line.type === 'command').map((line) => line.text));

	// When each line starts, in seconds. CSS does the rest.
	const script = $derived.by(() => {
		let next = 0.4;
		const timed = lines.map((line) => {
			const starts = next;
			const letters = line.type === 'command' ? Math.max(1, [...line.text].length) : 0;
			next += letters * 0.05 + 0.4;
			return { ...line, starts, letters };
		});
		return { timed, ends: next };
	});

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches) return;
		show = 'waiting';

		// Wait until the first line is 80px up the screen, or nobody would see the start. The buttons
		// underneath are taller than that, so it starts even at the very bottom of a page.
		const seen = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				seen.disconnect();
				if (show === 'waiting') show = 'playing';
			},
			{ rootMargin: '0px 0px -80px' }
		);
		seen.observe(list);
		return () => seen.disconnect();
	});

	function finish() {
		show = 'done';
		endedAt = performance.now();
	}

	function skipOrPlay() {
		if (show !== 'done') finish();
		// Two quick presses on Skip shouldn't start it all again.
		else if (performance.now() - endedAt > 500) show = 'playing';
	}

	async function copy() {
		said = '';
		try {
			await navigator.clipboard.writeText(commands.join('\n'));
			said = 'Copied';
		} catch {
			said = 'Couldn’t copy';
		}
	}

	$effect(() => {
		if (!said) return;
		const timer = setTimeout(() => (said = ''), 3000);
		return () => clearTimeout(timer);
	});
</script>

<figure class={['tfe-terminal', `tfe-terminal-${show}`]}>
	<figcaption>
		<span class="tfe-terminal-dots" aria-hidden="true"></span>
		{title}
	</figcaption>

	<div class="tfe-terminal-screen">
		<ol role="list" bind:this={list}>
			{#each script.timed as { type, text, starts, letters }, i (i)}
				<li class="tfe-terminal-{type}" style:--starts="{starts}s" style:--letters={letters}>
					{#if type === 'command'}<span class="tfe-terminal-prompt" aria-hidden="true">$</span>{/if}
					{#if type !== 'output'}<span class="tfe-terminal-unseen">{type === 'command' ? 'Command:' : 'Error:'}</span>{/if}
					<span class="tfe-terminal-text">{text}</span>
				</li>
			{/each}
		</ol>
		<div class="tfe-terminal-last">
			<!-- Ready for the next command. When this appears, the show is over. -->
			<span class="tfe-terminal-ready" aria-hidden="true" style:--starts="{script.ends}s" onanimationend={() => show === 'playing' && finish()}>
				<span class="tfe-terminal-prompt">$</span>
				<span class="tfe-terminal-cursor"></span>
			</span>
			<span role="status">{said}</span>
		</div>
	</div>

	<div class="tfe-terminal-foot">
		{#if show !== 'still'}
			<button type="button" class="tfe-terminal-skip" onclick={skipOrPlay} onkeydown={(event) => event.repeat && event.preventDefault()}>
				{show === 'done' ? 'Play again' : 'Skip'}
			</button>
		{/if}
		{#if commands.length}
			<button type="button" onclick={copy}>Copy<span class="tfe-terminal-unseen"> the commands</span></button>
		{/if}
	</div>
</figure>

<style>
	.tfe-terminal {
		--ink: #f8fafc;
		--green: #34d399;
		color-scheme: dark; /* A terminal is dark on a light page too. */
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		margin: 0;
		overflow: hidden;
		border: 1px solid #334155;
		border-radius: 0.75rem;
		background: #0f172a;
		color: var(--ink);
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 0.875rem;
		line-height: 1.6;
		direction: ltr; /* Commands read left to right in every language. */
		text-align: left;
	}

	figcaption {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem 1rem;
		background: #1e293b;
		overflow-wrap: anywhere;
	}

	/* One red dot, and its two shadows. */
	.tfe-terminal-dots {
		flex: none;
		width: 0.75rem;
		height: 0.75rem;
		margin-right: 2.25rem;
		border-radius: 50%;
		background: #ef4444;
		box-shadow: 1.15rem 0 #f59e0b, 2.3rem 0 #10b981;
	}

	.tfe-terminal-screen {
		padding: 1rem 1rem 0.5rem;
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative; /* Keeps the unseen words inside a box that scrolls. */
		margin: 0 0 0.25rem;
		padding: 0;
		list-style: none; /* Some sites number every li. */
		overflow-wrap: anywhere;
	}

	.tfe-terminal-text {
		white-space: pre-wrap; /* Keeps any spaces that line things up. */
	}

	.tfe-terminal-output { color: #a9b6c9; }
	.tfe-terminal-error { color: #fca5a5; }
	.tfe-terminal-prompt { color: var(--green); }

	.tfe-terminal-prompt,
	.tfe-terminal-unseen {
		-webkit-user-select: none;
		user-select: none; /* So copying by hand leaves them out. */
	}

	.tfe-terminal-unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.tfe-terminal-cursor {
		display: inline-block;
		width: 1ch;
		height: 1.2em;
		background: var(--ink);
		vertical-align: text-bottom;
	}

	/* There's always room beside the cursor, so "Copied" pushes nothing along. */
	.tfe-terminal-last {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.tfe-terminal-foot {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.5rem 0.5rem;
	}

	button {
		position: relative;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid #64748b;
		border-radius: 0.5rem;
		background: none;
		color: inherit;
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
	}

	.tfe-terminal-skip {
		min-width: 7.5rem; /* So it stays put when its words change. */
	}

	button:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -3px;
	}

	@media (hover: hover) {
		button:hover { background: #1e293b; }
	}

	/* The show. Each line waits for its turn, but it's always there, so nothing moves. */
	@media screen {
		:is(.tfe-terminal-waiting, .tfe-terminal-playing) :is(li, .tfe-terminal-ready) {
			animation: appear 0.01s var(--starts) both;
		}

		/* A command's letters are see-through, and a background paints them in, one step for each.
		   A second background, one letter wide, is the cursor. */
		@supports (background-clip: text) or (-webkit-background-clip: text) {
			:is(.tfe-terminal-waiting, .tfe-terminal-playing) .tfe-terminal-command .tfe-terminal-text {
				background:
					linear-gradient(var(--ink), var(--ink)) 0 0 / 0% 100% no-repeat,
					linear-gradient(var(--ink), var(--ink)) 0 0 / 1ch 100% no-repeat;
				-webkit-background-clip: text, border-box;
				background-clip: text, border-box;
				color: transparent;
				animation: type calc(var(--letters) * 0.05s) var(--starts) steps(var(--letters)) both;
			}

			/* See-through words would look blank when they're selected. */
			.tfe-terminal-text::selection {
				background: var(--ink);
				color: #0f172a;
			}
		}

		.tfe-terminal-waiting :is(li, .tfe-terminal-ready, .tfe-terminal-command .tfe-terminal-text) { animation-play-state: paused; }

		.tfe-terminal-done .tfe-terminal-cursor { animation: blink 1s step-end 3; }
	}

	@keyframes appear { from { opacity: 0; } }
	@keyframes type { to { background-size: 100% 100%, 1ch 100%; background-position: 0 0, calc(var(--letters) * 1ch + 1ch) 0; } }
	@keyframes blink { 50% { opacity: 0; } }

	@media print {
		.tfe-terminal, .tfe-terminal * { background: none; box-shadow: none; color: black; }
		.tfe-terminal-foot { display: none; }
	}
</style>
