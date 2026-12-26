<script lang="ts">
	import ComponentPageShell from '$lib/components/ComponentPageShell.svelte';
	import { catalogShellPropsForSlug } from '$lib/componentCatalog';
	import GestureGate from '$lib/components/GestureGate.svelte';

	const shell = catalogShellPropsForSlug('/gesturegate')!;

	let windowOpen = $state(false);
	let listOpen = $state(false);

	const snow = Array.from({ length: 40 }, (_, i) => ({ x: (i * 73) % 400, y: (i * 47) % 215, r: 1 + (i % 3) * 0.6 }));

	const codeExplanation =
		"CSS blurs the content, and a pale layer over it makes the frost. As you draw, the script notes where the pointer goes and joins the places with an SVG line. When you let go, a circle has to go most of the way round, at roughly the same distance from its middle. A tick has to go down, then back up. If it's right, a mask opens a hole in the frost, and CSS makes the hole grow. The button does the same for anyone who can't draw, and asks for a second press so it can't happen by accident.";
</script>

<svelte:head>
	<title>{shell.item.name} — TFE / Svelte Templates</title>
	<meta name="description" content={shell.item.description} />
</svelte:head>

<ComponentPageShell {...shell.props} tags={['Svelte 5', 'SVG', 'Touch', 'Accessible']} {codeExplanation}>
	{#snippet demo()}
		<div class="gg-demo">
			<section>
				<h3>Look outside</h3>
				<p>The window has frosted over. Draw a circle to see out.</p>
				<div class="gg-frame">
					<GestureGate bind:open={windowOpen} color="#0ea5e9">
						<svg class="gg-view" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A small house in the snow at night, with its lights on">
							<defs>
								<linearGradient id="gg-sky" x2="0" y2="1">
									<stop stop-color="#1e1b4b" />
									<stop offset="1" stop-color="#7c3aed" />
								</linearGradient>
							</defs>
							<rect width="400" height="300" fill="url(#gg-sky)" />
							<circle cx="310" cy="62" r="26" fill="#fef3c7" />
							<path d="M0 215q90-60 190-15t210-25v125H0z" fill="#a5b4fc" />
							<path d="M75 225l25-60 25 60zM82 195l18-50 18 50zM290 220l20-48 20 48zM296 195l14-38 14 38z" fill="#14532d" />
							<path d="M170 190h80v58h-80z" fill="#7f1d1d" />
							<path d="M158 194l52-44 52 44z" fill="#f8fafc" />
							<path d="M184 206h18v18h-18zM220 206h16v42h-16z" fill="#fcd34d" />
							<path d="M0 255q120-30 220-8t180-7v60H0z" fill="#f8fafc" />
							{#each snow as flake, i (i)}
								<circle cx={flake.x} cy={flake.y} r={flake.r} fill="white" opacity="0.85" />
							{/each}
						</svg>
					</GestureGate>
				</div>
				<button type="button" onclick={() => (windowOpen = false)}>Let it frost over</button>
			</section>

			<section>
				<h3>Tick it off</h3>
				<p>Done everything on today's list? Then tick it.</p>
				<div class="gg-frame">
					<GestureGate shape="tick" bind:open={listOpen} label="Draw a tick when you're done" buttonLabel="Tick it for me" confirmLabel="Press again if you're really done" color="#16a34a">
						<div class="gg-done">
							<strong>That's everything!</strong>
							<p>You've earned a sit-down, a biscuit, and one whole evening of nothing at all.</p>
							<a href="/">See what else we have</a>
						</div>
					</GestureGate>
				</div>
				<button type="button" onclick={() => (listOpen = false)}>Start again</button>
			</section>

			<p class="gg-note">
				<strong>This isn't security.</strong> The frost only covers things on the screen. What's behind it is already in the page, and anyone can find it. To keep something private, check who's asking on your server before you send it.
			</p>
		</div>
	{/snippet}

	{#snippet api()}
		<table>
			<thead>
				<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				<tr>
					<td><code>children</code></td>
					<td><code>Snippet</code></td>
					<td><code>—</code></td>
					<td>What's behind the frost.</td>
				</tr>
				<tr>
					<td><code>shape</code></td>
					<td><code>'circle' | 'tick'</code></td>
					<td><code>'circle'</code></td>
					<td>What to draw.</td>
				</tr>
				<tr>
					<td><code>open</code></td>
					<td><code>boolean</code></td>
					<td><code>false</code></td>
					<td>Whether the frost has cleared. Use bind:open to follow it, or to close it again.</td>
				</tr>
				<tr>
					<td><code>label</code></td>
					<td><code>string</code></td>
					<td><code>'Draw a circle to open'</code></td>
					<td>The words above the pad. They match the shape.</td>
				</tr>
				<tr>
					<td><code>againLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Not quite. Follow the dotted line.'</code></td>
					<td>Shown when the drawing isn't close enough.</td>
				</tr>
				<tr>
					<td><code>buttonLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Open without drawing'</code></td>
					<td>The button for people who can't draw, or would rather not.</td>
				</tr>
				<tr>
					<td><code>confirmLabel</code></td>
					<td><code>string</code></td>
					<td><code>'Press the button again to open'</code></td>
					<td>Shown after the button's first press.</td>
				</tr>
				<tr>
					<td><code>color</code></td>
					<td><code>string</code></td>
					<td><code>'currentColor'</code></td>
					<td>Colour of the line you draw. Any CSS colour.</td>
				</tr>
			</tbody>
		</table>
	{/snippet}
</ComponentPageShell>

<style>
	.gg-demo {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
		gap: 2.5rem 1.5rem;
	}

	section {
		display: grid;
		grid-row: span 4;
		grid-template-rows: subgrid; /* Lines the two gates up. */
		row-gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 18px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}

	p {
		margin: 0;
		color: var(--fg-2);
	}

	.gg-frame {
		display: grid;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
	}

	.gg-view {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 20rem;
		border-radius: var(--r-2);
	}

	.gg-done {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 0.75rem;
		height: 100%;
		padding: 2rem;
		text-align: center;
	}

	.gg-done strong {
		font-size: 1.75rem;
		line-height: 1.2;
	}

	button {
		justify-self: start;
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--border);
		border-radius: var(--r-1);
		background: var(--surface);
		color: var(--fg-1);
		font: inherit;
		cursor: pointer;
	}

	.gg-note {
		grid-column: 1 / -1;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
	}
</style>
