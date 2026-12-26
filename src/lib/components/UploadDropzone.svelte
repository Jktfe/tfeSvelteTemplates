<!--
  UploadDropzone — a box for choosing files. Drop them on it, paste them, or press it.

  It checks each file, says what's wrong in plain words, and shows a list that people
  can take files off again. Inside a form, it sends them like any other file box.
  It doesn't upload anything by itself.

  No dependencies beyond Svelte 5.
  Start with:
    <UploadDropzone bind:files accept="image/*,.pdf" maxFiles={5} maxMB={10} />
-->
<script lang="ts" module>
	import { onMount, type Snippet } from 'svelte';

	export interface UploadDropzoneProps {
		/** The files people have chosen. */
		files?: File[];
		label?: string;
		/** The kinds of file to take, such as 'image/*,.pdf'. Leave it out to take anything. */
		accept?: string;
		/** With 1, a new file takes the place of the old one. */
		maxFiles?: number;
		/** The biggest that each file can be, in megabytes. */
		maxMB?: number;
		/** What a form calls the files when it sends them. */
		name?: string;
		required?: boolean;
		disabled?: boolean;
		/** Anything you'd like to add to each file's row, such as a progress bar. */
		extra?: Snippet<[File]>;
	}

	/** Dropped and pasted files haven't been checked by the browser, so we do it. */
	export function isAccepted(file: File, accept: string) {
		const name = file.name.toLowerCase();
		const rules = accept.toLowerCase().split(',').map((rule) => rule.trim()).filter(Boolean);
		return (
			!rules.length ||
			rules.some((rule) => {
				if (rule === '*/*') return true;
				if (rule.startsWith('.')) return name.endsWith(rule);
				if (rule.endsWith('/*')) return file.type.startsWith(rule.slice(0, -1)); // 'image/*' becomes 'image/'.
				return file.type === rule;
			})
		);
	}

	/** Rounds up, so a file that's a little over the limit never looks as if it fits. */
	export function sizeInWords(bytes: number) {
		const units = ['bytes', 'KB', 'MB', 'GB'];
		let size = bytes;
		while (size >= 1000 && units.length > 1) {
			size /= 1000;
			units.shift();
		}
		return `${Math.ceil(size * 10) / 10} ${units[0]}`;
	}
</script>

<script lang="ts">
	let {
		files = $bindable([]),
		label = 'Add files',
		accept = '',
		maxFiles = 8,
		maxMB = 10,
		name,
		required = false,
		disabled = false,
		extra
	}: UploadDropzoneProps = $props();

	let input: HTMLInputElement;
	/** Whether someone is holding a file over us. */
	let over = $state(false);
	let problems = $state<string[]>([]);

	const limits = $derived(`${maxFiles === 1 ? 'One file' : `Up to ${maxFiles} files`}, ${maxMB} MB${maxFiles === 1 ? '' : ' each'}.`);
	/** 'image/*,.pdf,.docx' becomes 'image, .pdf or .docx'. */
	const kinds = $derived(
		new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(
			accept.split(',').map((rule) => rule.trim().replace('/*', '').replace(/.*\//, ''))
		)
	);

	function add(chosen: File[], folders: string[] = []) {
		problems = folders.map((folder) => `${folder} is a folder. Open it, and choose the files inside.`);
		const good = chosen.filter((file) => {
			if (!isAccepted(file, accept)) problems.push(`We can’t take ${file.name}. We take ${kinds} files.`);
			else if (file.size > maxMB * 1_000_000) problems.push(`${file.name} is ${sizeInWords(file.size)}. The limit is ${maxMB} MB.`);
			else return true;
		});

		const all = maxFiles === 1 && good.length ? good : [...new Set([...files, ...good])]; // A Set drops any repeats.
		const tooMany = all.length - maxFiles;
		if (tooMany > 0) problems.push(`That’s ${all.length} files. The limit is ${maxFiles}, so we left out the last ${tooMany === 1 ? 'one' : tooMany}.`);
		files = all.slice(0, maxFiles); // Always a new list, so the effect below runs even if nothing was added.
	}

	// On a slow phone, someone may have chosen a file before this code arrived.
	onMount(() => {
		if (input.files?.length) add([...input.files]);
	});

	// A form sends what's in the file box, and the browser only puts the latest choice there.
	// So we put our whole list back each time.
	$effect(() => {
		const list = new DataTransfer();
		for (const file of files) list.items.add(file);
		input.files = list.files;
	});

	function remove(file: File) {
		files = files.filter((other) => other !== file);
		problems = [];
		input.focus(); // The button is about to go, and the keyboard needs somewhere to be.
	}

	function clear() {
		files = [];
		problems = [];
	}

	function dragover(event: DragEvent) {
		if (!event.dataTransfer?.types.includes('Files')) return;
		event.preventDefault(); // Or the browser would open the file and leave your page.
		over = !input.matches(':disabled'); // The form around us may be the one that's disabled.
		if (!over) event.dataTransfer.dropEffect = 'none';
	}

	function drop(event: DragEvent) {
		if (!event.dataTransfer?.types.includes('Files')) return;
		event.preventDefault();
		over = false;
		if (input.matches(':disabled')) return;
		const folders = [...event.dataTransfer.items]
			.filter((item) => item.webkitGetAsEntry()?.isDirectory)
			.map((item) => item.getAsFile()?.name ?? 'That');
		add([...event.dataTransfer.files].filter((file) => !folders.includes(file.name)), folders);
	}

	function paste(event: ClipboardEvent) {
		if (!event.clipboardData?.files.length || input.matches(':disabled')) return;
		event.preventDefault();
		add([...event.clipboardData.files]);
	}
</script>

<!-- A form's Reset button empties the file box, so our list has to go too. -->
<svelte:document onreset={(event) => event.target === input.form && !event.defaultPrevented && clear()} />

<div
	class={['upload-dropzone', { over }]}
	role="group"
	aria-label={label}
	ondragover={dragover}
	ondragleave={(event) => (over &&= event.currentTarget.contains(event.relatedTarget as Node | null))}
	ondrop={drop}
	onpaste={paste}
>
	<label>
		<input
			bind:this={input}
			type="file"
			{name}
			{accept}
			{required}
			{disabled}
			multiple={maxFiles > 1}
			onchange={() => add([...(input.files ?? [])])}
		/>
		<span class="box">
			<strong>{label}</strong>
			<span>Press to choose, or drop {maxFiles === 1 ? 'one' : 'them'} here.</span>
			<small>{limits}</small>
		</span>
	</label>

	<div role="alert">
		{#each problems as problem, i (i)}<p>{problem}</p>{/each}
	</div>

	{#if files.length}
		<ul role="list">
			{#each files as file (file)}
				<li>
					<span class="picture">
						{file.name.includes('.') ? file.name.split('.').pop() : '?'}
						{#if file.type.startsWith('image/')}
							<!-- Once it's drawn, the browser can forget the address. If it can't be drawn, the letters show instead. -->
							<img
								src={URL.createObjectURL(file)}
								alt=""
								onload={(event) => URL.revokeObjectURL((event.target as HTMLImageElement).src)}
								onerror={(event) => ((event.target as HTMLImageElement).hidden = true)}
							/>
						{/if}
					</span>
					<span class="about">
						{file.name} <small>{sizeInWords(file.size)}</small>
						{@render extra?.(file)}
					</span>
					<button type="button" aria-label="Remove {file.name}" {disabled} onclick={() => remove(file)}>✕</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	/* Follows the page's light or dark theme, or the computer's if the page hasn't said. */
	.upload-dropzone {
		color-scheme: light dark;
		--accent: var(--dropzone-color, light-dark(#175dcc, #80b8ff));
		--paper: light-dark(white, #1f2937);
		--quiet: light-dark(#565b66, #b6bcc8);
		width: 100%;
		color: light-dark(#1f2937, #f9fafb);
		overflow-wrap: anywhere; /* File names can be very long, with no spaces. */
	}
	:global([data-theme='light']) .upload-dropzone {
		color-scheme: light;
	}
	:global([data-theme='dark']) .upload-dropzone {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .upload-dropzone {
		color-scheme: light;
	}

	label {
		display: block;
		position: relative;
	}
	/* The real file box is still there for the keyboard and screen readers. Pressing its label opens it. */
	input {
		position: absolute;
		bottom: 0;
		left: 50%;
		width: 1px;
		height: 1px;
		overflow: hidden; /* Safari's has words inside that would stick out. */
		opacity: 0;
	}
	.box {
		display: grid;
		gap: 0.35rem;
		padding: 2rem 1rem;
		border: 2px dashed var(--accent);
		border-radius: 0.75rem;
		background: var(--paper);
		text-align: center;
		cursor: pointer;
	}
	strong {
		font-size: 1.2rem;
	}
	small {
		color: var(--quiet);
		font-size: 0.9rem;
	}
	.box:hover,
	.over .box {
		background: color-mix(in srgb, var(--accent) 15%, var(--paper));
	}
	.over .box {
		border-style: solid;
	}
	input:focus-visible + .box,
	button:focus-visible {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	input:disabled + .box {
		border-color: var(--quiet);
		background: none;
		color: var(--quiet);
		cursor: not-allowed;
	}

	p {
		margin: 0.5rem 0 0;
		color: light-dark(#b3261e, #ffb4ab);
		font-weight: 600;
	}

	ul {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap; /* For very large text. */
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem;
		border-radius: 0.75rem;
		background: var(--paper);
	}
	.picture {
		display: grid;
		flex: none;
		place-items: center;
		position: relative;
		width: 3rem;
		height: 3rem;
		overflow: hidden;
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--accent) 20%, var(--paper));
		font-size: 0.8rem;
		font-weight: 700;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.about {
		flex: 1 1 6rem;
		min-width: 0;
	}
	button {
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		margin-left: auto;
		border: 0;
		border-radius: 50%;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:hover {
		background: color-mix(in srgb, var(--accent) 20%, transparent);
	}
</style>
