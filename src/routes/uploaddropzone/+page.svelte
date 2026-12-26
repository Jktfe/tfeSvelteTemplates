<!--
	============================================================
	UploadDropzone Demo Page (TFE shell)
	============================================================
-->
<script lang="ts">
	import UploadDropzone from '$lib/components/UploadDropzone.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/uploaddropzone')!;

	let files = $state<File[]>([]);
	let photo = $state<File[]>([]);
	let reply = $state('');
	let form: HTMLFormElement;

	/** What the hiring manager thinks of each file. The first match wins. */
	const opinions: [RegExp, string][] = [
		[/final.*final/i, 'Two finals and a “use this one”. We admire the hope.'],
		[/untitled/i, 'You had one job. Two, if you get this one.'],
		[/dog_[2-9]/i, 'Another dog. Also hired.'],
		[/dog/i, 'This is a dog. Hired.'],
		[/screen ?shot/i, 'A photo of your screen. The mouse pointer looks experienced.'],
		[/cat/i, 'The cat is over-qualified.'],
		[/invoice/i, 'Bold. We haven’t even met.'],
		[/cv|resume|résumé/i, 'An actual CV. We weren’t ready for this.'],
		[/\.(jpe?g|png|gif|webp|heic|svg)$/i, 'Lovely. Which one is you?']
	];
	const opinion = (file: File) => opinions.find(([words]) => words.test(file.name))?.[1] ?? 'We’ll read this one on the train.';

	/** Draws a small picture of a dog, so there's something to preview. */
	function dog(name: string, turn: number) {
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="hsl(${turn} 80% 75%)" d="M0 0h100v100H0z"/><text x="50" y="56" font-size="60" text-anchor="middle" dominant-baseline="middle" transform="rotate(${turn / 9 - 20} 50 50)">🐕</text></svg>`;
		return new File([svg], name, { type: 'image/svg+xml' });
	}

	/** Gives the box some files, just as if you'd dropped them on it. */
	function give(...given: File[]) {
		const dataTransfer = new DataTransfer();
		for (const file of given) dataTransfer.items.add(file);
		form.querySelector('.upload-dropzone')?.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
		reply = '';
	}

	const pretend = (name: string, size: number, type = 'application/pdf') => new File([new Uint8Array(size)], name, { type });

	const pockets = [
		{ label: 'My CV', give: () => give(pretend('cv_FINAL_final2_USE THIS ONE.pdf', 84_000)) },
		{ label: 'The other CV', give: () => give(pretend('Untitled.pdf', 0)) },
		{
			label: '14 photos of the dog',
			give: () => give(...Array.from({ length: 14 }, (_, i) => dog(i ? `dog_${i + 1}.jpg` : 'dog.jpg', i * 25)))
		},
		{ label: 'My passwords', give: () => give(pretend('passwords.xlsx', 9_000, '')) },
		{ label: 'My holiday, in full', give: () => give(pretend('holiday.pdf', 12_400_000)) }
	];

	function apply(event: SubmitEvent) {
		event.preventDefault();
		const sent = new FormData(form).getAll('cv').length;
		reply = `A real form would have sent ${sent === 1 ? 'one file' : `${sent} files`}. This one went nowhere, so you still need a job.`;
	}

	const codeExplanation =
		'It’s the browser’s own file box, with a nicer box drawn over it, so the keyboard, screen readers and forms all work as usual. Dropped and pasted files go through the same checks as chosen ones. Then the whole list is put back into the file box, so a form sends exactly what you can see.';
</script>

<svelte:head>
	<title>UploadDropzone — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'Files', 'Drag and drop', 'Forms']} {codeExplanation}>
	{#snippet demo()}
		<form bind:this={form} class="job" onsubmit={apply} onreset={() => (reply = '')}>
			<h3>Wanted: someone good</h3>
			<p>Send us your CV. We’ll read it straight away, and we will have opinions.</p>
			<UploadDropzone bind:files label="Your CV, please" accept="image/*,.pdf,.docx" maxFiles={5} maxMB={10} name="cv" required>
				{#snippet extra(file)}
					<em>{opinion(file)}</em>
				{/snippet}
			</UploadDropzone>
			<p class="row"><button>Apply</button> <button type="reset">Start again</button></p>
			<p role="status">{reply}</p>
			<p><strong>Nothing leaves your computer.</strong> No file is sent anywhere, so real ones are safe here.</p>

			<fieldset>
				<legend>No files handy? Try one of ours.</legend>
				{#each pockets as pocket (pocket.label)}
					<button type="button" onclick={pocket.give}>{pocket.label}</button>
				{/each}
			</fieldset>
		</form>

		<section class="job">
			<h3>And a photo, for the lanyard</h3>
			<p>With <code>maxFiles={'{1}'}</code>, a new one takes the place of the old one.</p>
			<UploadDropzone bind:files={photo} label="Your best side" accept="image/*" maxFiles={1} />
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr><td><code>files</code></td><td><code>File[]</code></td><td><code>[]</code></td><td>The files people have chosen. Use <code>bind:files</code>.</td></tr>
				<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Add files'</code></td><td>The large words in the box.</td></tr>
				<tr><td><code>accept</code></td><td><code>string</code></td><td>Anything</td><td>The kinds of file to take, such as <code>'image/*,.pdf'</code>.</td></tr>
				<tr><td><code>maxFiles</code></td><td><code>number</code></td><td><code>8</code></td><td>How many. With 1, a new file takes the place of the old one.</td></tr>
				<tr><td><code>maxMB</code></td><td><code>number</code></td><td><code>10</code></td><td>The biggest that each file can be, in megabytes.</td></tr>
				<tr><td><code>name</code></td><td><code>string</code></td><td>None</td><td>What a form calls the files when it sends them.</td></tr>
				<tr><td><code>required</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Whether a form needs at least one file.</td></tr>
				<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Stops people adding and removing files.</td></tr>
				<tr><td><code>extra</code></td><td><code>Snippet&lt;[File]&gt;</code></td><td>None</td><td>Anything to add to each file’s row, such as a progress bar.</td></tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.job {
		max-width: 36rem;
		margin: 0 auto 2.5rem;
	}
	h3 {
		margin: 0 0 0.25rem;
		font-size: 1.5rem;
		font-weight: 700;
	}
	p {
		margin: 0 0 1rem;
	}
	em {
		display: block;
	}
	.row {
		margin-top: 1rem;
	}
	.job button {
		margin: 0 0.35rem 0.5rem 0;
		padding: 0.5rem 1rem;
		border: 1px solid currentColor;
		border-radius: 2rem;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 0.5rem;
		font-weight: 700;
	}
</style>
