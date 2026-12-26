<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import SpeedDial, { type SpeedDialType } from '$lib/components/SpeedDial.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/speeddial')!;
	const samples = [
		{ id: 'photo', label: 'Photo', filename: 'harbour.jpg', size: '2.4 MB' },
		{ id: 'document', label: 'Document', filename: 'weekend-notes.pdf', size: '84 KB' },
		{ id: 'link', label: 'Link', filename: 'Weekend itinerary', size: 'Web link' }
	] as const;
	type Sample = (typeof samples)[number];

	let draft = $state('A few ideas for Saturday on the coast.');
	let attachments = $state<Sample[]>([]);
	let announcement = $state('');
	let open = $state(false);
	let layout = $state<SpeedDialType>('circle');
	let playgroundOpen = $state(false);
	let playgroundAction = $state('');
	const layouts: { id: SpeedDialType; label: string; radius: number }[] = [
		{ id: 'linear', label: 'Line', radius: 50 },
		{ id: 'circle', label: 'Circle', radius: 94 },
		{ id: 'semi-circle', label: 'Half circle', radius: 78 },
		{ id: 'quarter-circle', label: 'Quarter circle', radius: 100 }
	];
	const playgroundRadius = $derived(layouts.find(({ id }) => id === layout)?.radius ?? 80);

	function add(sample: Sample) {
		if (attachments.some(({ id }) => id === sample.id)) {
			announcement = `${sample.filename} is already attached.`;
			return;
		}
		attachments = [...attachments, sample];
		announcement = `Attached ${sample.filename}.`;
	}

	function remove(sample: Sample) {
		attachments = attachments.filter(({ id }) => id !== sample.id);
		announcement = `Removed ${sample.filename}.`;
	}
</script>

<svelte:head>
	<title>SpeedDial — TFE / Svelte Templates</title>
	<meta name="description" content="A labelled action button that fans out into shortcuts, with a working attachment demo." />
</svelte:head>

{#snippet paperclip()}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="m9 12.5 5.2-5.2a2.1 2.1 0 0 1 3 3l-7.5 7.5a3.7 3.7 0 0 1-5.2-5.2l8.4-8.4a5 5 0 0 1 7.1 7.1l-8.5 8.5" />
	</svg>
{/snippet}

{#snippet sampleIcon(id: Sample['id'])}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		{#if id === 'photo'}
			<rect x="3" y="4" width="18" height="16" rx="3" />
			<path d="m4 16 5-5 4 4 3-3 4 4" /><circle cx="16" cy="8" r=".65" fill="currentColor" />
		{:else if id === 'document'}
			<path d="M6 3h7l5 5v13H6zM13 3v6h5M9 13h6m-6 4h6" />
		{:else}
			<path d="m10 13 4-4m-5 1-3 3a3 3 0 0 0 4 4l3-3m2-1 3-3a3 3 0 0 0-4-4l-3 3" />
		{/if}
	</svg>
{/snippet}

<ComponentPageShell
	{...shell.props}
	codeExplanation="The trigger is an ordinary disclosure button. Each action moves from the trigger to its point in the fan; the caption is part of the button, so it works without hover. Pass an emoji or your own Svelte snippet for each icon."
	tags={['Svelte 5', 'Keyboard', 'Zero dependencies']}
>
	{#snippet demo()}
		<div class="showcase">
			<section class="composer" aria-labelledby="draft-title">
				<header class="draft-header">
					<span class="draft-letter" aria-hidden="true">W</span>
					<div><p class="eyebrow">To · Weekend club</p><h3 id="draft-title">New message</h3></div>
					<span class="draft-tag">Draft</span>
				</header>
				<textarea aria-label="Message draft" bind:value={draft} rows="2"></textarea>
				<div class="attachment-tray">
					{#if attachments.length > 0}
						<ul aria-label="Attachments">
							{#each attachments as sample (sample.id)}
								<li>
									<span class="attachment-icon">{@render sampleIcon(sample.id)}</span>
									<span class="attachment-name"><strong>{sample.filename}</strong><small>{sample.size}</small></span>
									<button class="remove" type="button" aria-label={`Remove ${sample.filename}`} onclick={() => remove(sample)}>×</button>
								</li>
							{/each}
						</ul>
					{:else}
						<p>No attachments yet.</p>
					{/if}
				</div>
				<div class="draft-footer">
					<span class="attachment-count">{attachments.length} {attachments.length === 1 ? 'attachment' : 'attachments'}</span>
					<SpeedDial
						type="quarter-circle"
						direction="up"
						radius={104}
						buttonLabel="Attach"
						buttonIcon={paperclip}
						bind:isOpen={open}
						actions={[
							{ ...samples[0], icon: photoIcon, onclick: () => add(samples[0]) },
							{ ...samples[1], icon: documentIcon, onclick: () => add(samples[1]) },
							{ ...samples[2], icon: linkIcon, onclick: () => add(samples[2]) }
						]}
					/>
				</div>
			</section>
			<p class="demo-note"><span>{open ? 'Choose an attachment' : 'Try the Attach button'}.</span> Nothing is uploaded or sent.</p>
			<p class="sr-only" role="status">{announcement}</p>

			<section class="playground" aria-labelledby="layout-title">
				<h3 id="layout-title">Try another layout</h3>
				<p>The same shortcuts can follow a line or an arc.</p>
				<div class="options" role="group" aria-label="Fan layout">
					{#each layouts as option (option.id)}
						<button type="button" aria-pressed={layout === option.id} onclick={() => { layout = option.id; playgroundOpen = true; }}>{option.label}</button>
					{/each}
				</div>
				<div class={['layout-stage', `layout-${layout}`]}>
					<SpeedDial
						type={layout}
						radius={playgroundRadius}
						bind:isOpen={playgroundOpen}
						actions={[
							{ id: 'photo', label: 'Photo', icon: photoIcon, onclick: () => (playgroundAction = 'Photo') },
							{ id: 'document', label: 'File', icon: documentIcon, onclick: () => (playgroundAction = 'File') },
							{ id: 'link', label: 'Link', icon: linkIcon, onclick: () => (playgroundAction = 'Link') }
						]}
					/>
				</div>
				<p role="status">Last action: {playgroundAction || 'None yet'}</p>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<!-- The wide table must scroll with the keyboard on narrow screens. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="api-scroll" role="region" aria-label="SpeedDial properties" tabindex="0">
			<table>
				<thead><tr><th scope="col">Prop</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr></thead>
				<tbody>
					<tr><td><code>actions</code></td><td><code>SpeedDialAction[]</code></td><td><code>[]</code></td><td>Actions with a unique ID, visible label, and optional icon, callback, disabled state and class.</td></tr>
					<tr><td><code>type</code></td><td><code>'linear' | 'circle' | 'semi-circle' | 'quarter-circle'</code></td><td><code>'linear'</code></td><td>Geometry of the fan.</td></tr>
					<tr><td><code>direction</code></td><td><code>'up' | 'down' | 'left' | 'right'</code></td><td><code>'up'</code></td><td>Line direction, full-circle start, half-circle midpoint or quarter-circle endpoint.</td></tr>
					<tr><td><code>radius</code></td><td><code>number</code></td><td><code>80</code></td><td>Spacing between linear actions or distance from the centre for a radial layout, in pixels.</td></tr>
					<tr><td><code>transitionDelay</code></td><td><code>number</code></td><td><code>24</code></td><td>Opening stagger in milliseconds; ignored with reduced motion.</td></tr>
					<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Disables the trigger and hides any open actions.</td></tr>
					<tr><td><code>buttonIcon</code></td><td><code>string | Snippet</code></td><td><code>'+'</code></td><td>Decorative trigger icon; strings are plain text.</td></tr>
					<tr><td><code>buttonLabel</code></td><td><code>string</code></td><td><code>'Actions'</code></td><td>Visible label for the trigger.</td></tr>
					<tr><td><code>isOpen</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Bindable open state.</td></tr>
				</tbody>
			</table>
		</div>
	{/snippet}
</ComponentPageShell>

{#snippet photoIcon()}{@render sampleIcon('photo')}{/snippet}
{#snippet documentIcon()}{@render sampleIcon('document')}{/snippet}
{#snippet linkIcon()}{@render sampleIcon('link')}{/snippet}

<style>
	.showcase { position: relative; width: min(100%, 34rem); margin-inline: auto; }
	.composer {
		overflow-wrap: anywhere;
		border: 1px solid var(--border);
		border-radius: 1.15rem;
		background: var(--surface-1);
		color: var(--fg-1);
		box-shadow: 0 .4rem 1rem #0001;
	}
	.draft-header {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: .55rem;
		padding: .8rem;
		border-bottom: 1px solid var(--border);
	}
	.draft-letter {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: .65rem;
		background: #216761;
		color: white;
		font: 700 1rem / 1 Georgia, serif;
	}
	.eyebrow, .draft-tag, .attachment-count {
		color: var(--fg-2);
		font: 600 .68rem / 1.2 var(--font-mono);
	}
	.eyebrow { margin: 0 0 .15rem; }
	h3 { margin: 0; font: 700 clamp(1.05rem, 3vw, 1.5rem) / 1.15 Georgia, serif; }
	.draft-tag { padding: .25rem .4rem; border: 1px solid var(--border); border-radius: .3rem; }
	textarea {
		display: block;
		width: calc(100% - 1.6rem);
		margin: .5rem .8rem 0;
		padding: .3rem 0;
		resize: vertical;
		border: none;
		background: transparent;
		color: inherit;
		font: .92rem / 1.45 var(--font-body, system-ui);
	}
	.attachment-tray { min-height: 3rem; padding: 0 .8rem; }
	.attachment-tray p { margin: 0; padding-block: .35rem; font-size: .79rem; color: var(--fg-2); }
	.attachment-tray ul { display: grid; gap: .3rem; margin: 0; padding: 0; list-style: none; }
	.attachment-tray li {
		display: grid;
		grid-template-columns: 1.2rem minmax(0, 1fr) 44px;
		align-items: center;
		gap: .5rem;
		padding-inline-start: .6rem;
		border: 1px solid var(--border);
		border-radius: .5rem;
		background: var(--surface-2, var(--surface-1));
	}
	.attachment-name { display: grid; gap: .1rem; font-size: .79rem; }
	.attachment-name small { color: var(--fg-2); }
	.remove { min-height: 44px; border: 0; background: none; color: inherit; font-size: 1.35rem; cursor: pointer; }
	.draft-footer { display: flex; align-items: center; justify-content: space-between; gap: .25rem; padding: .5rem .65rem .65rem; }
	.demo-note, .playground p { margin: .5rem 0 0; color: var(--fg-2); font-size: .82rem; }
	.demo-note span { color: var(--fg-1); font-weight: 650; }
	.playground { margin-top: 1.6rem; padding-top: 1rem; border-top: 1px solid var(--border); }
	.options { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .65rem; }
	.options button {
		min-height: 44px;
		padding: 0 .55rem;
		border: 1px solid var(--border);
		border-radius: .4rem;
		background: transparent;
		color: var(--fg-1);
		font: 600 .76rem / 1.2 system-ui, sans-serif;
		cursor: pointer;
	}
	.options button[aria-pressed='true'] { background: var(--surface-2, var(--surface-1)); border-color: currentColor; }
	.layout-stage {
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 15.25rem;
		margin-top: .6rem;
		border-radius: .7rem;
		background: radial-gradient(circle, var(--border) 1px, transparent 1px) 50% / 12px 12px;
	}
	.layout-linear { align-items: end; padding-bottom: .65rem; }
	.layout-quarter-circle { place-items: end; padding: 0 1rem .65rem; }
	.api-scroll { overflow-x: auto; }
	.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
