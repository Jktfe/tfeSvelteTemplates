<!--
  TagInput — type some words, and they turn into tags.

  Enter or a comma adds a tag, and so does leaving the box. You can paste a whole
  list. Backspace in an empty box puts the last tag back, as words you can change.
  If a tag isn't allowed, it says why, and nothing you typed is lost.

  No dependencies beyond Svelte 5.20.
  Start with:
    <TagInput bind:value={fillings} label="What's in the sandwich?" />
-->
<script lang="ts" module>
	export interface TagInputProps {
		/** The question, or the name of the list. Everybody sees it. */
		label: string;
		/** The tags. Use bind:value. */
		value?: string[];
		/** Shown in the empty box. */
		placeholder?: string;
		/** The most tags there can be. */
		max?: number;
		/** Say why a tag isn't allowed, such as "Too long". Return nothing if it's fine. */
		check?: (tag: string) => string | false | undefined;
		/** In a form, every tag is sent under this name. */
		name?: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import { flushSync, tick } from 'svelte';

	let { label, value = $bindable([]), placeholder = '', max = Infinity, check, name, disabled = false }: TagInputProps = $props();

	const uid = $props.id();
	const start = $state.snapshot(value); // A form's reset button goes back to this. A copy, as the page can add to its own list.
	let whole: HTMLElement;
	let box: HTMLInputElement;
	/** What's in the box, before it's a tag. */
	let words = $state('');
	/** The last tag that was refused, and why. */
	let refused = '';
	let reason = $state('');

	const split = (text: string) => text.split(/[,\n]/).map((part) => part.trim()).filter(Boolean);

	function whyNot(tag: string) {
		if (value.some((other) => other.toLowerCase() === tag.toLowerCase())) return `You’ve already got “${tag}”.`;
		if (value.length >= max) return `That’s all ${max}. Take one out first.`;
		return check?.(tag) || '';
	}

	/** Turns the words into tags. Any that are refused stay in the box, to be changed. */
	function add() {
		const all = split(words);
		words = reason = '';
		for (const tag of all) {
			const why = whyNot(tag);
			if (why) {
				refused = tag;
				reason = why;
				words += `${tag}, `; // The comma keeps the next word apart, for people who type without looking up.
			} else {
				value = [...value, tag];
			}
		}
	}

	function typed(event: Event) {
		if (!split(words).includes(refused)) reason = ''; // They've changed it, so stop telling them off.
		// Look for a comma here, not in keydown, as many phones don't say which key was pressed.
		const { data, isComposing } = event as InputEvent;
		if (data?.includes(',') && !isComposing) add();
	}

	function pasted(event: ClipboardEvent) {
		const text = event.clipboardData?.getData('text') ?? '';
		if (!/[,\n]/.test(text.trim())) return; // It isn't a list, so paste it as usual.
		event.preventDefault();
		// Like any paste, it replaces whatever was selected.
		words = `${words.slice(0, box.selectionStart!)},${text},${words.slice(box.selectionEnd!)}`;
		add();
	}

	function pressed(event: KeyboardEvent) {
		// In Japanese and Chinese, Enter also picks a word from a menu. 229 is how Safari says so.
		if (event.isComposing || event.keyCode === 229) return;
		if (event.key === 'Tab') add();
		// In an empty box, Enter sends the form as usual. Holding it a moment too long doesn't.
		if (event.key === 'Enter' && (words.trim() || event.repeat)) {
			event.preventDefault();
			add();
		}
		// Holding Backspace to clear a word mustn't carry on into the tags.
		if (event.key === 'Backspace' && !words && value.length && !event.repeat) {
			event.preventDefault();
			words = value[value.length - 1];
			value = value.slice(0, -1);
			reason = '';
		}
	}

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== box.form) return;
		setTimeout(() => {
			if (event.defaultPrevented) return;
			value = start;
			words = reason = '';
		});
	}

	/** Selecting words can end outside the box. That isn't leaving it, so remember where the press began. */
	let startedHere = false;

	/**
	 * Adds a half-typed word when somebody presses something else, such as Save.
	 * This runs just before Save's own click. Any sooner, and a new tag could push
	 * Save out from under the mouse.
	 */
	function pressedElsewhere(event: MouseEvent) {
		if (words && !startedHere && !whole.contains(event.target as Node)) flushSync(add);
		startedHere = false;
	}

	async function remove(at: number) {
		value = value.filter((_, i) => i !== at);
		reason = '';
		await tick();
		// Keep the keyboard's place: on the next tag, or the last one, or the box.
		const buttons = whole.querySelectorAll('button');
		(buttons[Math.min(at, buttons.length - 1)] ?? box).focus();
	}
</script>

<svelte:window
	onpointerdowncapture={(event) => (startedHere = whole.contains(event.target as Node))}
	onclickcapture={pressedElsewhere}
/>
<svelte:document onreset={reset} />

<div class={['tag-input', { off: disabled }]} bind:this={whole}>
	<label for="{uid}-box">{label}</label>
	<!-- Pressing the space between tags goes to the box, as you'd expect. -->
	<div
		class="field"
		role="presentation"
		onclick={(event) => event.target === event.currentTarget && box.focus()}
	>
		<ul role="list" aria-label={label}>
			<!-- Counted, not named: removing one then leaves its neighbours alone, and two the same can't crash it. -->
			{#each value as tag, i (i)}
				<li>
					<span>{tag}</span>
					{#if !disabled}
						<!-- Holding Enter would take the next tag as well, and the one after that. -->
						<button
							type="button"
							aria-label="Remove {tag}"
							onclick={() => remove(i)}
							onkeydown={(event) => event.repeat && event.preventDefault()}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
						</button>
						{#if name}<input type="hidden" {name} value={tag} />{/if}
					{/if}
				</li>
			{/each}
		</ul>
		<input
			id="{uid}-box"
			type="text"
			autocomplete="off"
			enterkeyhint="done"
			{placeholder}
			{disabled}
			aria-describedby="{uid}-why"
			aria-invalid={reason ? 'true' : undefined}
			bind:this={box}
			bind:value={words}
			oninput={typed}
			onpaste={pasted}
			onkeydown={pressed}
		/>
	</div>
	<p id="{uid}-why" class={{ refused: reason }} role="status">{reason || (value.length >= max ? `That’s all ${max}.` : '')}</p>
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.tag-input {
		color-scheme: light dark;
		color: var(--tag-ink, light-dark(#1f2430, #eceef4));
	}
	:global([data-theme='light']) .tag-input {
		color-scheme: light;
	}
	:global([data-theme='dark']) .tag-input {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .tag-input {
		color-scheme: light;
	}
	.off {
		opacity: 0.6;
	}

	label {
		display: block;
		margin-bottom: 0.375rem;
		font-weight: 600;
	}
	.field {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		padding: 0.375rem;
		border: 1px solid light-dark(#80869a, #7b8196);
		border-radius: 0.625rem;
		background: var(--tag-field, light-dark(#ffffff, #1b1d24));
		cursor: text;
	}
	/* The list steps aside, so tags and the box share the same lines. */
	ul {
		display: contents;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		max-width: 100%;
		margin: 0;
		padding-inline-start: 0.625rem;
		border: 1px solid transparent; /* High-contrast mode draws this in, so tags keep their edges. */
		border-radius: 0.375rem;
		background: var(--tag-paper, light-dark(#e4e9fb, #333a57));
		cursor: default;
	}
	li span {
		min-width: 0;
		padding-block: 0.25rem;
		padding-inline-end: 0.625rem;
		overflow-wrap: anywhere;
	}
	li span:not(:last-child) {
		padding-inline-end: 0;
	}

	button {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		padding: 0;
		border: 0;
		border-radius: 0.375rem;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	svg {
		width: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
	}
	@media (hover: hover) {
		button:hover {
			background: light-dark(#0000001a, #ffffff26);
		}
	}
	/* Big enough for a thumb. */
	@media (pointer: coarse) {
		button {
			width: 2.75rem;
			height: 2.75rem;
		}
	}

	input[type='text'] {
		flex: 1 1 8rem;
		box-sizing: border-box;
		min-width: 0;
		min-height: 1.75rem;
		padding: 0.25rem;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: max(1rem, 16px); /* Any smaller, and an iPhone zooms in. */
	}
	input::placeholder {
		color: light-dark(#5b6172, #a9afbd);
		opacity: 1;
	}
	button:focus-visible {
		outline: 3px solid;
	}
	/* The whole field lights up, instead of the box inside it. */
	@supports selector(:has(*)) {
		input:focus-visible {
			outline: none;
		}
		.field:has(input:focus-visible) {
			outline: 3px solid;
		}
	}

	/* Its line is always there, so nothing below jumps when it speaks. */
	p {
		min-height: 1.5em;
		margin: 0.25rem 0 0;
		font-size: 0.875rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.refused {
		color: light-dark(#b01530, #ff9dac);
		font-weight: 600;
	}
</style>
