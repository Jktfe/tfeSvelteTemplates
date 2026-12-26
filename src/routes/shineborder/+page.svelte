<!-- ShineBorder demo: one real use, a playground, then the frame on different shapes. -->
<script lang="ts">
	import PauseButton from '../PauseButton.svelte';
	import ShineBorder from '$lib/components/ShineBorder.svelte';
	import CopyButton from '$lib/components/CopyButton.svelte';
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';

	const shell = catalogShellPropsForSlug('/shineborder')!;

	const palettes = [
		{ name: 'Electric', color: '#38bdf8', colorTo: '#6366f1' },
		{ name: 'Sunset', color: '#fbbf24', colorTo: '#ec4899' },
		{ name: 'Aurora', color: '#34d399', colorTo: '#8b5cf6' },
		{ name: 'Ember', color: '#fb7185', colorTo: '#f97316' }
	];

	// .raw keeps the original object, so `palette === option` works below.
	let palette = $state.raw(palettes[0]);
	let duration = $state(4);
	let borderWidth = $state(2);
	let borderRadius = $state(20);

	const playgroundCode = $derived(`<ShineBorder
  color="${palette.color}"
  colorTo="${palette.colorTo}"
  duration={${duration}}
  borderWidth={${borderWidth}}
  borderRadius={${borderRadius}}
>
  <p style="padding: 1rem">Look at me!</p>
</ShineBorder>`);

	const codeExplanation =
		'A sweep of colour turns round the centre of the box, like a radar. A mask cuts out the middle, so all you see is a bright spot travelling round the edge. It is all CSS: no JavaScript runs after it renders.';

	let paused = $state(false);
</script>

<svelte:head>
	<title>ShineBorder — TFE / Svelte Templates</title>
	<meta
		name="description"
		content="Send a light travelling round the edge of anything. One Svelte 5 file, no dependencies."
	/>
</svelte:head>

<ComponentPageShell
	{...shell.props}
	tags={['Svelte 5', 'CSS-only', 'Animated', 'One file']}
	{codeExplanation}
>
	{#snippet demo()}
		<PauseButton bind:paused />
		<section class="sb-section">
			<h4>Playground</h4>
			<p>Pick a palette, move a slider, then copy the code underneath.</p>

			<div class="sb-stage">
				<div class="sb-hero">
					<ShineBorder {paused}
						color={palette.color}
						colorTo={palette.colorTo}
						{duration}
						{borderWidth}
						{borderRadius}
					>
						<div class="sb-plan" style:border-radius="{Math.max(0, borderRadius - borderWidth)}px">
							<span class="sb-tag" style:color={palette.color}>Most popular</span>
							<strong>£12 <small>a month</small></strong>
							<p>The one you want people to notice first.</p>
						</div>
					</ShineBorder>
				</div>
			</div>

			<div class="sb-controls">
				<div class="sb-palettes" role="group" aria-label="Palette">
					{#each palettes as option (option.name)}
						<button
							type="button"
							aria-pressed={palette === option}
							onclick={() => (palette = option)}
						>
							<span
								style:background="linear-gradient(135deg, {option.color}, {option.colorTo})"
								aria-hidden="true"
							></span>
							{option.name}
						</button>
					{/each}
				</div>
				<label>
					Seconds per lap: {duration}
					<input type="range" min="1" max="10" step="0.5" bind:value={duration} />
				</label>
				<label>
					Thickness: {borderWidth}px
					<input type="range" min="1" max="8" bind:value={borderWidth} />
				</label>
				<label>
					Roundness: {borderRadius}px
					<input type="range" min="0" max="48" bind:value={borderRadius} />
				</label>
			</div>
			<div class="sb-code">
				<pre><code>{playgroundCode}</code></pre>
				<div class="sb-copy">
					<CopyButton value={playgroundCode} size="lg" ariaLabel="Copy this ShineBorder example" />
				</div>
			</div>
		</section>

		<section class="sb-section">
			<h4>Any shape</h4>
			<p>The frame follows whatever you put inside it. The middle is hollow, so your background shows.</p>

			<div class="sb-stage sb-shapes">
				<ShineBorder {paused} color="#34d399" colorTo="#38bdf8" borderRadius={999}>
					<button type="button" class="sb-button">Start free</button>
				</ShineBorder>
				<ShineBorder {paused} color="#fbbf24" colorTo="#ec4899" borderRadius={999} duration={5} borderWidth={3}>
					<div class="sb-avatar" role="img" aria-label="Avatar with the initials AL">AL</div>
				</ShineBorder>
				<ShineBorder {paused} color="#a78bfa" borderRadius={12} duration={6}>
					<input class="sb-input" type="text" aria-label="Ask a question" placeholder="Ask anything…" />
				</ShineBorder>
			</div>
		</section>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>What it changes</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'#146ef5'</code></td>
					<td>Colour of the light. Any CSS colour works.</td>
				</tr>
				<tr>
					<td><code>colorTo</code></td>
					<td><code>string</code></td>
					<td>same as <code>color</code></td>
					<td>Colour the tail fades into.</td>
				</tr>
				<tr>
					<td><code>duration</code></td>
					<td><code>number</code></td>
					<td><code>3</code></td>
					<td>Seconds for one lap. Bigger is slower.</td>
				</tr>
				<tr>
					<td><code>borderWidth</code></td>
					<td><code>number</code></td>
					<td><code>2</code></td>
					<td>Frame thickness, in pixels.</td>
				</tr>
				<tr>
					<td><code>borderRadius</code></td>
					<td><code>number</code></td>
					<td><code>8</code></td>
					<td>Corner roundness, in pixels.</td>
				</tr>
				<tr>
					<td><code>paused</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Holds the light where it is.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.sb-section + .sb-section {
		margin-top: 40px;
	}
	.sb-section > h4 {
		margin: 0 0 4px;
		font-size: 16px;
	}
	.sb-section > p {
		margin: 0 0 16px;
		color: var(--fg-2);
		font-size: 14px;
	}

	/* Always dark: a light shows up best in the dark. */
	.sb-stage {
		display: grid;
		place-items: center;
		padding: 56px 20px;
		border-radius: 12px;
		background: radial-gradient(circle at 50% 30%, #1b2334, #0a0d14 70%);
		color: #f4f6fb;
	}
	.sb-shapes {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 40px;
	}

	.sb-hero {
		width: min(320px, 100%);
	}
	.sb-plan {
		display: grid;
		gap: 10px;
		padding: 32px;
		background: rgb(255 255 255 / 0.04);
	}
	.sb-plan strong {
		font-size: 44px;
		line-height: 1;
	}
	.sb-plan small {
		font-size: 15px;
		font-weight: 400;
		opacity: 0.7;
	}
	.sb-plan p {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
		opacity: 0.8;
	}
	.sb-tag {
		font-size: 13px;
		font-weight: 600;
	}

	.sb-controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 16px 24px;
		margin: 20px 0 16px;
	}
	.sb-palettes {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.sb-palettes button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 16px 0 10px;
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.sb-palettes button[aria-pressed='true'] {
		border-color: var(--fg-1);
		box-shadow: inset 0 0 0 1px var(--fg-1);
	}
	.sb-palettes span {
		width: 22px;
		height: 22px;
		border-radius: 50%;
	}
	.sb-controls label {
		display: grid;
		gap: 6px;
		font-size: 14px;
	}
	.sb-controls input {
		width: 100%;
		accent-color: var(--accent);
	}
	.sb-code {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 16px;
		border-radius: 8px;
		background: var(--surface-2);
		color: var(--fg-1);
		font-size: 13px;
	}
	.sb-code pre {
		min-width: 0; /* lets long lines wrap instead of squashing the button */
		margin: 0;
		font-family: var(--font-mono);
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.sb-copy {
		flex: none;
	}
	.sb-copy :global(button) {
		min-height: 44px; /* big enough for a thumb */
	}

	.sb-button,
	.sb-input {
		min-height: 48px;
		padding: 0 28px;
		border: 0;
		border-radius: inherit;
		background: transparent;
		color: inherit;
		font: inherit;
	}
	.sb-button {
		border-radius: 999px;
		font-weight: 600;
		cursor: pointer;
	}
	.sb-input {
		width: 220px;
		border-radius: 10px;
		padding: 0 16px;
	}
	.sb-input::placeholder {
		color: #a9b2c5;
	}
	.sb-button:focus-visible,
	.sb-input:focus-visible,
	.sb-palettes button:focus-visible {
		outline: 3px solid #7cc4ff;
		outline-offset: 5px;
	}
	.sb-avatar {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		font-size: 22px;
		font-weight: 600;
	}
</style>
