<!--
  PinInput — for typing in a code from a text message, an email or an app.

  It's one ordinary text box, with a row of squares drawn behind it. So typing,
  pasting and screen readers work as usual, and phones can offer to fill in the code.

  No dependencies beyond Svelte 5.
  Start with <PinInput bind:value={code} label="The code we sent you" />.
-->
<script lang="ts" module>
	import type { HTMLInputAttributes } from 'svelte/elements';

	/** Anything else, such as `name`, `required` or `disabled`, goes straight to the text box. */
	export interface PinInputProps extends Omit<HTMLInputAttributes, 'value'> {
		/** What to type. Everybody sees it. */
		label: string;
		/** The code so far. Use bind:value. */
		value?: string;
		/** How many characters are in the code. */
		length?: number;
		/** Set this for codes with letters in them too. */
		letters?: boolean;
		/** What's wrong with the code. Leave it empty when nothing is. */
		error?: string;
		/** Runs each time somebody finishes a code. */
		onComplete?: (code: string) => void;
	}
</script>

<script lang="ts">
	let { label, value = $bindable(''), length = 6, letters = false, error = '', onComplete, id, ...rest }: PinInputProps = $props();

	const uid = $props.id();
	/** The code, or nothing if a database sent null. */
	const current = $derived(value ?? '');
	/** Where a form's reset button goes back to. */
	const start = value ?? '';
	let box: HTMLInputElement;
	/** Why the last paste was turned down. */
	let refused = $state('');
	const what = $derived(`${length} ${letters ? 'letters and digits' : 'digits'}`);

	/** Takes out spaces and dashes, and swaps the wide digits of a Japanese keyboard for ordinary ones. */
	const tidy = (text: string) => text.normalize('NFKC').replace(/[\s-]/g, '');
	const fits = (code: string) => code.length <= length && (letters ? /^[a-z0-9]*$/i : /^[0-9]*$/).test(code);

	function typed(event: Event) {
		const { isComposing, inputType } = event as InputEvent;
		if (isComposing) return; // They're still choosing a character, on a Japanese keyboard for example.

		refused = '';
		const before = current;
		const code = tidy(box.value);
		if (fits(code) || inputType?.startsWith('delete')) value = code; // Rubbing out is always allowed.

		if (box.value !== current) {
			// Something didn't belong. Take it out, and leave the cursor where it was.
			const cursor = box.selectionStart! - (box.value.length - current.length);
			box.value = current;
			box.setSelectionRange(cursor, cursor);
		}

		// Pasting the same code again counts as another try. Pressing the space bar doesn't.
		if (current.length === length && (current !== before || inputType === 'insertFromPaste')) onComplete?.(current);
	}

	function pasted(event: ClipboardEvent) {
		const code = tidy(event.clipboardData?.getData('text') ?? '');
		if (fits(code)) {
			if (code.length === length) box.select(); // A whole code replaces whatever is there.
			return;
		}

		// It isn't a code. It might be the whole message, but a wrong guess would be worse than none.
		event.preventDefault();
		refused = '';
		// Wait a moment, so that a screen reader says it again if the last paste was wrong too.
		setTimeout(() => (refused = `That isn’t a code with ${what}.`), 50);
	}

	/** Waits a moment, so the whole page has had its chance to call the reset off. */
	function reset(event: Event) {
		if (event.target !== box.form) return;
		setTimeout(() => {
			if (!event.defaultPrevented) value = start;
		});
	}
</script>

<svelte:document onreset={reset} />

<div class="pin-input" style:--length={length}>
	<label for={id ?? uid}>{label}</label>
	<div class="squares">
		{#each { length }, i (i)}
			<span class={{ next: i === current.length }}></span>
		{/each}
		<input
			autocomplete="one-time-code"
			inputmode={letters ? 'text' : 'numeric'}
			autocapitalize="off"
			autocorrect="off"
			spellcheck="false"
			pattern={`.{${length}}`}
			title={what}
			{...rest}
			bind:this={box}
			id={id ?? uid}
			value={current}
			defaultValue={start}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby="{uid}-error"
			oninput={typed}
			oncompositionend={typed}
			onpaste={pasted}
		/>
	</div>
	<p id="{uid}-error" role="alert">{refused || error}</p>
</div>

<style>
	.pin-input {
		--gap: 0.5rem;
		--square: 2.75rem;
		container-type: inline-size;
		/* The width to use when a parent shrinks to fit. Without it, that would be nothing. */
		contain-intrinsic-inline-size: calc(var(--length) * 3.25rem);
		min-width: 0; /* But let a flex row make it narrower. */
		color-scheme: light dark;
		--ink: var(--pin-ink, light-dark(#1f2430, #eceef4));
		color: var(--ink);
	}
	/* Follows the nearest light or dark theme, or the computer's if the page hasn't said. */
	:global([data-theme='light']) .pin-input { color-scheme: light; }
	:global([data-theme='dark']) .pin-input { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .pin-input { color-scheme: light; }

	label {
		display: block;
		margin-bottom: 0.5rem;
		font-weight: 600;
	}

	.squares {
		--each: calc(var(--square) + var(--gap));
		position: relative;
		display: flex;
		gap: var(--gap);
		width: calc(var(--length) * var(--each) - var(--gap));
		direction: ltr; /* Codes read from left to right in every language. */
		border-radius: 0.5rem;
		overflow: hidden;
		overflow: clip; /* Better, as it can't be scrolled by the cursor. */
	}
	/* On a phone, the squares shrink to fit. */
	@supports (width: 1cqi) {
		.squares { --square: min(2.75rem, (100cqi + var(--gap)) / var(--length) - var(--gap)); }
	}
	.squares:focus-within {
		outline: 2px solid;
		outline-offset: 4px;
	}

	span {
		box-sizing: border-box;
		flex: none;
		width: var(--square);
		height: 3.25rem;
		border: 1px solid;
		border-radius: 0.5rem;
	}
	.squares:focus-within .next { border-width: 3px; }

	/* The gaps between the letters put each one in the middle of its square. */
	input {
		position: absolute;
		inset: 0 auto 0 0;
		box-sizing: border-box;
		/* One square too wide, so that a full box has room for the cursor and doesn't scroll. */
		width: calc((var(--length) + 1) * var(--each));
		padding: 0 0 0 calc((var(--square) - 1ch) / 2);
		border: 0;
		outline: 0;
		background: none;
		color: inherit;
		forced-color-adjust: none; /* High-contrast mode puts a strip behind words, which would cut through the squares. */
		font: 600 1.5rem ui-monospace, Menlo, Consolas, monospace;
		letter-spacing: calc(var(--each) - 1ch);
	}

	/* When the browser fills in a code, it paints the box and its words. This hides its paint, and keeps our colour. */
	input:autofill {
		background-clip: text;
		-webkit-text-fill-color: var(--ink);
	}

	.pin-input:has(:disabled) { opacity: 0.6; }

	p { margin: 0.5rem 0 0; }
	p:empty { margin: 0; }
</style>
