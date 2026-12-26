<!--
  ===========================================================
  EDITOR
  ===========================================================
  WHAT — a pop-up form for adding or changing a card, with a live preview.

  FEATURES
  - See the card change as you type
  - The browser checks the form, and points to the first thing to fix
  - If saving fails, the form stays open with everything still in it
  - Clicking outside won't throw away work you've started

  ACCESSIBILITY
  - A native <dialog> keeps the keyboard inside, closes on Escape, and
    puts you back where you were
  - Every field has a visible label; the colours are ordinary radio buttons

  DEPENDENCIES — none

  USAGE — show it while you need it, and hide it when it's done
    {#if open}
      <Editor onSave={save} onCancel={() => (open = false)} />
    {/if}

  PROPS
  | Prop          | Type                          | Default  | Description                       |
  | ------------- | ----------------------------- | -------- | --------------------------------- |
  | mode          | 'create' | 'edit'             | 'create' | Changes the title and the button  |
  | initialData   | Partial<EditorData>           | {}       | Fills in the form to begin with   |
  | usingDatabase | boolean                       | false    | False warns that nothing is kept  |
  | onSave        | (data) => void | Promise<void> | —        | Gets the finished card            |
  | onCancel      | () => void                    | —        | They closed it without saving     |
  ===========================================================
-->
<script lang="ts" module>
	export interface EditorData {
		id?: number;
		heading: string;
		compactText: string;
		expandedText: string;
		imageSrc: string;
		imageAlt: string;
		bgColor?: string;
		category?: string;
	}

	export interface EditorProps {
		mode?: 'create' | 'edit';
		initialData?: Partial<EditorData>;
		usingDatabase?: boolean;
		onSave?: (data: EditorData) => void | Promise<void>;
		onCancel?: () => void;
	}

	// "value" is what gets saved. These are Tailwind's names for the colours, but
	// you don't need Tailwind: change them to anything your own cards understand.
	const colours = [
		{ name: 'Lime', value: 'bg-lime-100', css: '#ecfccb' },
		{ name: 'Paper', value: '#fbf7ee', css: '#fbf7ee' },
		{ name: 'Blue', value: 'bg-blue-100', css: '#dbeafe' },
		{ name: 'Cyan', value: 'bg-cyan-100', css: '#cffafe' },
		{ name: 'Green', value: 'bg-green-100', css: '#dcfce7' },
		{ name: 'Amber', value: 'bg-amber-100', css: '#fef3c7' },
		{ name: 'Purple', value: 'bg-purple-100', css: '#f3e8ff' },
		{ name: 'Pink', value: 'bg-pink-100', css: '#fce7f3' },
		{ name: 'Red', value: 'bg-red-100', css: '#fee2e2' }
	];
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';

	let {
		mode = 'create',
		initialData = {},
		usingDatabase = false,
		onSave,
		onCancel
	}: EditorProps = $props();

	const uid = $props.id();

	// A copy, so that nothing outside changes until you save.
	const card = $state<EditorData>(
		untrack(() => ({
			heading: '',
			compactText: '',
			expandedText: '',
			imageSrc: '',
			imageAlt: '',
			bgColor: 'bg-lime-100',
			category: 'editor-demo',
			...$state.snapshot(initialData)
		}))
	);

	let dialogEl: HTMLDialogElement;
	let formEl: HTMLFormElement;
	let problemEl = $state<HTMLElement>();
	let changed = $state(false);
	let saving = $state(false);
	let problem = $state('');
	let gone = false;

	// Updated when you finish typing an address, not at every letter.
	let previewSrc = $state(untrack(() => card.imageSrc));
	const background = $derived(
		colours.find((colour) => colour.value === card.bgColor)?.css ?? card.bgColor
	);

	// Open as soon as we are on the page. When we are taken away, go back to
	// whatever opened us.
	$effect(() => {
		const opener = document.activeElement as HTMLElement | null;
		const dialog = dialogEl;
		dialog.showModal();
		return () => {
			gone = true;
			dialog.close(); // Until it closes, nothing behind it can have focus.
			opener?.focus();
		};
	});

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;

		// Spaces alone don't count as an answer, so tidy up and check again.
		for (const field of ['heading', 'compactText', 'expandedText', 'imageAlt'] as const) {
			card[field] = card[field]?.trim() ?? '';
		}
		await tick();
		if (!formEl.reportValidity()) return;

		// Safari lets you keep typing in a locked field if you're already in it.
		(document.activeElement as HTMLElement | null)?.blur();
		saving = true;
		problem = '';
		try {
			await onSave?.($state.snapshot(card));
		} catch (error) {
			problem = error instanceof Error ? error.message : 'Please try again.';
		}
		saving = false;
		await tick();
		problemEl?.focus();
		problemEl?.scrollIntoView({ block: 'start' }); // A long message is read from its first line.
	}
</script>

<!-- Clicking the dialog itself, not something inside it, means the backdrop. -->
<dialog
	bind:this={dialogEl}
	class="editor"
	aria-labelledby="{uid}-title"
	oncancel={(event) => saving && event.preventDefault()}
	onclose={() => !gone && onCancel?.()}
	onclick={(event) => event.target === dialogEl && !changed && !saving && dialogEl.close()}
>
	<form bind:this={formEl} onsubmit={save} oninput={() => (changed = true)}>
		<h2 id="{uid}-title">{mode === 'create' ? 'Create a card' : 'Edit card'}</h2>

		{#if !usingDatabase}
			<p class="note">No database is connected, so your changes won't be kept.</p>
		{/if}

		<div class="preview" style:background aria-hidden="true">
			<div class="picture">
				{#if previewSrc}
					<img src={previewSrc} alt="" onerror={() => (previewSrc = '')} />
				{/if}
			</div>
			<div class="words">
				<strong>{card.heading || 'Your heading'}</strong>
				<span>{card.compactText || 'A short description'}</span>
			</div>
		</div>

		<!-- Locked while saving, so a late change can't be left behind. -->
		<div class="fields" inert={saving}>
			<label>
				Heading
				<input name="heading" bind:value={card.heading} required maxlength="255" />
			</label>

			<label>
				Short description
				<textarea name="compactText" bind:value={card.compactText} required rows="2"></textarea>
			</label>

			<label>
				Full description
				<textarea name="expandedText" bind:value={card.expandedText} required rows="4"></textarea>
			</label>

			<label>
				Image address
				<input
					name="imageSrc"
					type="url"
					bind:value={card.imageSrc}
					onchange={() => (previewSrc = card.imageSrc)}
					required
					placeholder="https://example.com/photo.jpg"
				/>
			</label>

			<label>
				What the image shows
				<input name="imageAlt" bind:value={card.imageAlt} required maxlength="255" />
				<small>Read aloud to people who can't see it.</small>
			</label>

			<fieldset>
				<legend>Background colour</legend>
				{#each colours as colour (colour.value)}
					<label class="swatch" style:--swatch={colour.css}>
						<input type="radio" name="bgColor" value={colour.value} bind:group={card.bgColor} />
						{colour.name}
					</label>
				{/each}
			</fieldset>
		</div>

		<footer>
			{#if problem}
				<p bind:this={problemEl} class="problem" role="alert" tabindex="-1">
					That didn't save. {problem}
				</p>
			{/if}
			<button type="button" disabled={saving} onclick={() => dialogEl.close()}>Cancel</button>
			<button class="save" aria-busy={saving}>
				{#if saving}Saving…{:else}{mode === 'create' ? 'Create card' : 'Save changes'}{/if}
			</button>
		</footer>
	</form>
</dialog>

<style>
	.editor {
		color-scheme: light dark;
		--ed-surface: light-dark(#ffffff, #1b1e24);
		--ed-text: light-dark(#111827, #f1f5f9);
		--ed-muted: light-dark(#59636f, #a8b3c2);
		--ed-field: light-dark(#ffffff, #12151a);
		--ed-border: light-dark(#8691a1, #6c7888);
		--ed-line: light-dark(#e5e7eb, #333a45);
		--ed-accent: light-dark(#1d62d8, #8ab8ff);
		--ed-on-accent: light-dark(#ffffff, #0b1524);
		--ed-problem: light-dark(#b42318, #ff9c92);
		--ed-note: light-dark(#fef3c7, #3b2f10);
		box-sizing: border-box;
		width: min(38rem, 100% - 1.5rem);
		max-width: none;
		max-height: calc(100% - 1.5rem);
		padding: 0;
		border: 0;
		border-radius: 14px;
		background: var(--ed-surface);
		color: var(--ed-text);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
		overscroll-behavior: contain;
	}

	:global([data-theme='light']) .editor {
		color-scheme: light;
	}
	:global([data-theme='dark']) .editor {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .editor {
		color-scheme: light;
	}

	/* Keep the page behind still while this is open. */
	:global(html:has(.editor[open])) {
		overflow: hidden;
	}

	.editor::backdrop {
		background: rgba(0, 0, 0, 0.55);
	}

	form,
	.fields {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.1rem;
	}

	form {
		--edge: min(1.5rem, 5vw);
		padding: 1.5rem var(--edge) 0;
	}

	.fields[inert] {
		opacity: 0.6;
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: 1.4rem;
		font-weight: 600;
	}

	.note {
		padding: 0.7rem 0.9rem;
		border-radius: 8px;
		background: var(--ed-note);
		font-size: 0.925rem;
	}

	/* ---------- The preview ---------- */

	/* The card's own colours are all pale, so its words are always dark. */
	.preview {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem;
		border: 1px solid var(--ed-line);
		border-radius: 12px;
		color: #1a202c;
		transition: background 0.25s;
	}

	/* Always takes up the same space, so nothing jumps when a picture loads. */
	.picture {
		flex: none;
		width: 5rem;
		height: 5rem;
		overflow: hidden;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.08);
	}

	.picture img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Drops below the picture when the text is too large to sit beside it. */
	.words {
		flex: 1 1 10rem;
		display: grid;
		gap: 0.2rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.words span {
		font-size: 0.925rem;
	}

	/* ---------- The fields ---------- */

	label,
	legend {
		font-size: 0.95rem;
		font-weight: 600;
	}

	label {
		display: grid;
		gap: 0.35rem;
	}

	small {
		color: var(--ed-muted);
		font-size: 0.85rem;
		font-weight: 400;
	}

	/* 16px or more, or iPhones zoom in when you tap a field. */
	input,
	textarea,
	button {
		box-sizing: border-box;
		font: inherit;
		font-size: max(16px, 1rem);
	}

	input:not([type='radio']),
	textarea {
		width: 100%;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--ed-border);
		border-radius: 8px;
		background: var(--ed-field);
		color: inherit;
		font-weight: 400;
	}

	textarea {
		resize: vertical;
	}

	/* Only turns red after you've had a chance to fill it in. */
	input:user-invalid,
	textarea:user-invalid {
		border-color: var(--ed-problem);
		box-shadow: 0 0 0 1px var(--ed-problem);
	}

	:is(input, textarea, button, .problem):focus-visible {
		outline: 3px solid var(--ed-accent);
		outline-offset: 2px;
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 0.4rem;
		padding: 0;
	}

	.swatch {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.5rem 0.8rem;
		border: 1px solid var(--ed-border);
		border-radius: 99px;
		background: var(--swatch);
		color: #1a202c;
		font-size: 0.9rem;
		font-weight: 500;
		cursor: pointer;
	}

	.swatch input {
		margin: 0;
		accent-color: #1a202c;
		color-scheme: light;
	}

	/* ---------- The buttons ---------- */

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.75rem;
		margin: 0 calc(-1 * var(--edge));
		padding: 1rem var(--edge);
		border-top: 1px solid var(--ed-line);
	}

	.problem {
		flex: 1 1 100%;
		color: var(--ed-problem);
		overflow-wrap: anywhere;
	}

	button {
		min-height: 44px;
		padding: 0.5rem 1.2rem;
		border: 1px solid var(--ed-border);
		border-radius: 8px;
		background: none;
		color: inherit;
		cursor: pointer;
	}

	.save {
		border-color: var(--ed-accent);
		background: var(--ed-accent);
		color: var(--ed-on-accent);
		font-weight: 600;
	}

	button:disabled,
	[aria-busy='true'] {
		cursor: progress;
		opacity: 0.65;
	}

	@media (prefers-reduced-motion: no-preference) {
		.editor[open] {
			animation: editor-rise 0.3s cubic-bezier(0.22, 1, 0.36, 1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.preview {
			transition: none;
		}
	}

	@keyframes editor-rise {
		from {
			opacity: 0;
			translate: 0 2rem;
		}
	}
</style>
