<script lang="ts">
	import { asset } from '$app/paths';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import AvatarStack from '$lib/components/AvatarStack.svelte';

	const shell = catalogShellPropsForSlug('/avatarstack')!;

	const photo = (name: string) => asset(`/img/photos/face-${name}.webp`);

	const teamWithImages = [
		{ name: 'Ana Silva', src: photo('mustard') },
		{ name: 'Ben Carter', src: photo('glasses') },
		{ name: 'Chloe Nakamura', src: photo('sage') },
		{ name: 'Dev Patel', src: photo('beige') },
		{ name: 'Emma Osei', src: photo('laughing') },
		{ name: 'Felix Brandt', src: photo('floral') },
		{ name: 'Gabi Rossi', src: photo('leaves') }
	];

	const initialsOnly = [
		{ name: 'Ana Silva' },
		{ name: 'Ben Carter' },
		{ name: 'Chloe Nakamura' },
		{ name: 'Dev Patel' }
	];

	const reactions = [
		{ name: 'Alex' }, { name: 'Bethany' }, { name: 'Camille' }, { name: 'Dylan' },
		{ name: 'Erin' }, { name: 'Felipe' }, { name: 'Gabi' }, { name: 'Hugo' },
		{ name: 'Ivy' }, { name: 'Jordan' }, { name: 'Kira' }, { name: 'Leo' }
	];

	const mixed = [
		{ name: 'Harriet Moss' },
		{ name: 'Maggie Holt', src: photo('silver') },
		{ name: 'Idris Bell' }
	];
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'Identity', 'Overflow', 'A11y']}
	codeExplanation="AvatarStack overlaps avatars using negative margins (no transforms, no z-index gymnastics) and only renders max + 1 nodes regardless of how many people you pass — keeping the DOM tiny. Each avatar is a button with aria-label set to the full name, and the optional '+N' overflow tile carries a tooltip for the next hidden person. The fallback chain is image → explicit initials → derived initials → deterministic colour, so a 404 never shows broken art."
>
	{#snippet demo()}
		<div class="as-stack">
			<section class="as-card">
				<h3 class="as-h3">Four of a team of seven</h3>
				<div class="as-cell"><AvatarStack people={teamWithImages} max={4} /></div>
			</section>

			<section class="as-card">
				<h3 class="as-h3">No photographs, just initials</h3>
				<div class="as-cell"><AvatarStack people={initialsOnly} max={4} size={44} /></div>
			</section>

			<section class="as-card">
				<h3 class="as-h3">Twelve people, squeezed up</h3>
				<div class="as-cell"><AvatarStack people={reactions} max={5} size={28} overlap={10} /></div>
			</section>

			<section class="as-card">
				<h3 class="as-h3">Some with a photograph, some without</h3>
				<div class="as-cell"><AvatarStack people={mixed} max={5} size={48} /></div>
				<p class="as-note">Anybody without a photograph gets their initials.</p>
			</section>

			<section class="as-card">
				<h3 class="as-h3">Without the number on the end</h3>
				<div class="as-cell"><AvatarStack people={teamWithImages} max={3} showOverflow={false} /></div>
			</section>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>people</code></td>
					<td><code>AvatarStackPerson[]</code></td>
					<td><code>[]</code></td>
					<td>Array of {'{ name, src?, initials? }'} objects.</td>
				</tr>
				<tr>
					<td><code>max</code></td>
					<td><code>number</code></td>
					<td><code>4</code></td>
					<td>Avatars rendered before the +N overflow tile.</td>
				</tr>
				<tr>
					<td><code>size</code></td>
					<td><code>number</code></td>
					<td><code>36</code></td>
					<td>Diameter in pixels for each avatar.</td>
				</tr>
				<tr>
					<td><code>overlap</code></td>
					<td><code>number</code></td>
					<td><code>12</code></td>
					<td>Pixels each avatar overlaps the one before it.</td>
				</tr>
				<tr>
					<td><code>borderColor</code></td>
					<td><code>string</code></td>
					<td><code>"white"</code></td>
					<td>Ring colour separating avatars.</td>
				</tr>
				<tr>
					<td><code>showOverflow</code></td>
					<td><code>boolean</code></td>
					<td><code>true</code></td>
					<td>Render the +N tile when people.length &gt; max.</td>
				</tr>
				<tr>
					<td><code>class</code></td>
					<td><code>string</code></td>
					<td><code>""</code></td>
					<td>Extra class names forwarded to the root.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.as-stack { display: grid; gap: 16px; }
	.as-card {
		display: grid;
		gap: 12px;
		padding: 18px;
		border: 1px solid var(--border);
		border-top: 2px solid #a87b2d;
		background: var(--surface);
	}
	.as-h3 {
		margin: 0;
		font: 400 1.25rem/1.3 Georgia, serif;
	}
	.as-cell {
		padding: 14px;
		background: var(--surface-2);
		border-radius: var(--r-2);
		display: flex;
		justify-content: center;
	}
	.as-note {
		margin: 0;
		font: 12px var(--font-mono);
		color: var(--fg-3);
	}
</style>
