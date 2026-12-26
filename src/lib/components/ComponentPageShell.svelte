<!--
	============================================================
	ComponentPageShell
	============================================================

	WHAT
	The canonical layout shell for every TFE component demo page.
	Renders a consistent header + sidebar shell so all 100+
	component routes share the same anatomy:

	  ┌──────────────────────────────────────────────────┐
	  │  Components / <Category> / <Name>               │   breadcrumb
	  │  <NAME>                                          │   Anton title
	  │  Short description of what this component does.  │   Plex lede
	  ├───────────────────────────┬──────────────────────┤
	  │  Live Demo                │  Installation        │
	  │  ▢▢▢ (slot: demo)         │  Dependencies        │
	  │  Implementation           │  Agent Instructions  │
	  │  ```svelte                │  Resources           │
	  │  <Component ... />        │  Tags                │
	  │  ``` (slot: code)         │                      │
	  │  Code explanation prose   │                      │
	  │  API table (slot: api)    │                      │
	  └───────────────────────────┴──────────────────────┘

	WHY
	The .pen design (tfeconcepts.pen) defines this anatomy as the
	standard. Existing demo pages can adopt the shell by wrapping
	their content with named snippets. No rewrite required —
	everything you don't pass is simply omitted.

	ACCESSIBILITY
	• Each section is a real <section> with an aria-labelledby
	• Headings step h1 → h2 → h3 in document order
	• Code blocks have role="region" + aria-label
	• Hover transitions are disabled under prefers-reduced-motion

	USAGE
	<ComponentPageShell
	  name="MagicCard"
	  category="Cards & Layout"
	  description="Cards with mouse-tracking spotlight effects."
	  install="cp src/lib/components/MagicCard.svelte ./src/lib"
	  dependencies={['Svelte 5+', 'Zero external dependencies']}
	  source="src/lib/components/MagicCard.svelte"
	  demoPath="src/routes/magiccard/+page.svelte"
	  agentSteps={[
	    'Copy MagicCard.svelte into your project.',
	    'Import and wrap any element to add a spotlight.',
	    'Tune gradientColor as an RGBA hex string.'
	  ]}
	  tags={['Svelte 5', 'Hover', 'CSS', 'Theme-aware']}
	  resources={[
	    { label: 'Source', href: '...' },
	    { label: 'Tests', href: '...' }
	  ]}
	  usageSnippet={`<MagicCard gradientColor="#D9F99D40" />`}
	  codeExplanation="Tracks pointer position…"
	>
	  {#snippet demo()}<MagicCardDemo />{/snippet}
	  {#snippet api()}<table>…</table>{/snippet}
	</ComponentPageShell>

	PROPS
	| name             | required | what                                   |
	|------------------|----------|----------------------------------------|
	| name             | yes      | Component display name (PascalCase ok) |
	| category         | yes      | Category label, e.g. 'Cards & Layout'  |
	| description      | yes      | One-sentence summary                   |
	| install          | no       | Shell command shown in install card    |
	| dependencies     | no       | Lines shown in the Dependencies card   |
	| packages         | no       | npm packages, for the agent prompt     |
	| files            | no       | Other files to copy with the component |
	| source           | no       | Path to source file (auto-resources)   |
	| demoPath         | no       | Path to demo file                      |
	| agentSteps       | no       | Numbered prose for the agent card      |
	| tags             | no       | Chip strings                           |
	| resources        | no       | { label, href }[]                      |
	| usageSnippet     | no       | Code inside the implementation block   |
	| codeExplanation  | no       | Prose paragraph beneath the code       |
	| docsPath         | no       | Sibling .md path; HTML comes from the  |
	|                  |          | server via page.data.componentDocs     |
	| docsHtml         | no       | Pre-rendered HTML (overrides docsPath) |

	SNIPPETS
	| name | what                                              |
	|------|---------------------------------------------------|
	| demo | The interactive demo (required-ish)              |
	| api  | The API/props table or list                       |

	The agent prompt block wraps the existing AgentPromptCopy
	component so identical install instructions render across
	the whole site.
-->

<script lang="ts" module>
	export interface ResourceLink {
		label: string;
		href: string;
	}

	export interface ShelfNavigationLink {
		name: string;
		href: string;
		description: string;
	}

	export interface ShelfNavigation {
		shelf: string;
		index: number;
		total: number;
		previous?: ShelfNavigationLink;
		next?: ShelfNavigationLink;
	}

	export interface ComponentPageShellProps {
		name: string;
		category: string;
		description: string;
		install?: string;
		dependencies?: string[];
		/** npm packages the agent prompt tells people to install. */
		packages?: string[];
		/** Other files that have to be copied with the component. */
		files?: string[];
		source?: string;
		demoPath?: string;
		agentSteps?: string[];
		tags?: string[];
		resources?: ResourceLink[];
		usageSnippet?: string;
		codeExplanation?: string;
		/** Override the filename CodeBlock displays in its title bar (defaults to `${name}.svelte`) */
		codeFileName?: string;
		/** Override the syntax language for the Implementation snippet (defaults to 'svelte') */
		codeLanguage?: string;
		/** Previous/next sibling links within the same catalog shelf. */
		shelfNavigation?: ShelfNavigation;
		/**
		 * Pre-rendered, sanitised HTML for the "Logic explainer" section.
		 * Takes precedence over `docsPath` when both are given.
		 */
		docsHtml?: string;
		/**
		 * Repo-relative path of the sibling `<Component>.md`. The root
		 * `+layout.server.ts` renders that doc on the server and exposes it as
		 * `page.data.componentDocs`; the shell only uses it when the paths
		 * match, so a stray doc from another route can never leak in. When
		 * neither this nor `docsHtml` resolves, the section is hidden.
		 */
		docsPath?: string;
		demo?: import('svelte').Snippet;
		api?: import('svelte').Snippet;
	}
</script>

<script lang="ts">
	import { page } from '$app/state';
	import AgentPromptCopy from './AgentPromptCopy.svelte';
	import CodeBlock from './CodeBlock.svelte';
	import CopyButton from './CopyButton.svelte';

	let {
		name,
		category,
		description,
		install,
		dependencies = [],
		packages = [],
		files = [],
		source,
		demoPath,
		agentSteps = [],
		tags = [],
		resources = [],
		usageSnippet,
		codeExplanation,
		codeFileName,
		codeLanguage = 'svelte',
		shelfNavigation,
		docsHtml,
		docsPath,
		demo,
		api
	}: ComponentPageShellProps = $props();

	const resolvedFileName = $derived(codeFileName ?? `${name}.svelte`);

	// Docs are rendered server-side so the markdown pipeline and the full doc
	// corpus never ship to the browser; each page receives only its own HTML.
	const resolvedDocsHtml = $derived.by(() => {
		if (docsHtml) return docsHtml;
		const serverDocs = page.data.componentDocs;
		if (docsPath && serverDocs && serverDocs.path === docsPath) return serverDocs.html;
		return undefined;
	});
</script>

<article class="cp-page">
	<div class="cp-wrap">
		<!-- ===== Header ===== -->
		<header class="cp-head">
			<div class="cp-crumb">
				<a href="/">Components</a> <span aria-hidden="true">/</span>
				<a href="/#components">{category}</a> <span aria-hidden="true">/</span>
				<b>{name}</b>
			</div>
			<h1 class="cp-title">{name}</h1>
			<p class="cp-desc">{description}</p>
		</header>

		<!-- ===== Two-col body ===== -->
		<div class="cp-body">
			<div class="cp-main">
				<!-- Live Demo -->
				<section class="cp-card cp-demo" aria-labelledby="cp-demo-title">
					<header class="cp-card__head">
						<h2 id="cp-demo-title">Live demo</h2>
						<span class="cp-eyebrow">01</span>
					</header>
					<div class="cp-demo__shell">
						{#if demo}{@render demo()}{:else}
							<div class="cp-demo__placeholder">
								<p>Drop your interactive demo into this slot.</p>
							</div>
						{/if}
					</div>
				</section>

				<!-- Implementation -->
				{#if usageSnippet || codeExplanation}
					<section class="cp-card" aria-labelledby="cp-impl-title">
						<header class="cp-card__head">
							<h2 id="cp-impl-title">Implementation</h2>
							<span class="cp-eyebrow">02</span>
						</header>
						{#if usageSnippet}
							<CodeBlock
								code={usageSnippet}
								variant="titled"
								size="md"
								language={codeLanguage}
								fileName={resolvedFileName}
								copyable
							/>
							<!-- One line so the import path never surprises anyone: the snippets are written for a new project, where `#lib` is the default. -->
							<p class="cp-impl-note">Imports use <code>#lib/…</code>, as a new SvelteKit&nbsp;3 project does. In a SvelteKit&nbsp;2 project, write <code>$lib/…</code> instead.</p>
						{/if}
						{#if codeExplanation}
							<p class="cp-prose">{codeExplanation}</p>
						{/if}
					</section>
				{/if}

				<!-- Logic explainer (rendered from the sibling .md doc) -->
				{#if resolvedDocsHtml}
					<section class="cp-card cp-explainer" aria-labelledby="cp-explainer-title">
						<header class="cp-card__head">
							<h2 id="cp-explainer-title">Logic explainer</h2>
							<span class="cp-eyebrow">03</span>
						</header>
						<!-- Docs HTML is sanitised by sanitize-html upstream in renderMarkdown -->
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						<div class="cp-explainer__body">{@html resolvedDocsHtml}</div>
					</section>
				{/if}

				<!-- API -->
				{#if api}
					<section class="cp-card" aria-labelledby="cp-api-title">
						<header class="cp-card__head">
							<h2 id="cp-api-title">API</h2>
							<span class="cp-eyebrow">04</span>
						</header>
						<div class="cp-api">{@render api()}</div>
					</section>
				{/if}
			</div>

			<!-- ===== Sidebar ===== -->
			<aside class="cp-side" aria-label="Component metadata">
				{#if install}
					<section class="cp-card cp-card--side" aria-labelledby="cp-install-title">
						<header class="cp-card__head">
							<h3 id="cp-install-title">Installation</h3>
							<CopyButton value={install} variant="icon" size="sm" ariaLabel="Copy install command" />
						</header>
						<p class="cp-install-hint">Run this in your project's folder.</p>
						<pre class="cp-install"><code>{install}</code></pre>
					</section>
				{/if}

				{#if dependencies.length}
					<section class="cp-card cp-card--side" aria-labelledby="cp-deps-title">
						<header class="cp-card__head">
							<h3 id="cp-deps-title">Dependencies</h3>
						</header>
						<ul role="list" class="cp-list">
							{#each dependencies as dep (dep)}
								<li>{dep}</li>
							{/each}
							{#if files.length}
								<li>
									{#if files.length <= 4}
										Copied with it: {files.map((file) => file.split('/').pop()).join(', ')}
									{:else}
										Copied with it: {files.length} more files
									{/if}
								</li>
							{/if}
						</ul>
					</section>
				{/if}

				{#if agentSteps.length || source}
					<section class="cp-card cp-card--side cp-card--agent" aria-labelledby="cp-agent-title">
						<header class="cp-card__head">
							<h3 id="cp-agent-title">For your agent</h3>
						</header>
						{#if agentSteps.length}
							<ol role="list" class="cp-steps">
								{#each agentSteps as step, i (step)}
									<li><b>{String(i + 1).padStart(2, '0')}</b><span>{step}</span></li>
								{/each}
							</ol>
						{/if}
						<AgentPromptCopy
							{name}
							summary={description}
							componentPath={source}
							demoPath={demoPath}
							deps={packages}
							{files}
							usage={usageSnippet}
							compact
						/>
					</section>
				{/if}

				{#if resources.length}
					<section class="cp-card cp-card--side" aria-labelledby="cp-res-title">
						<header class="cp-card__head">
							<h3 id="cp-res-title">Resources</h3>
						</header>
						<ul role="list" class="cp-list cp-list--links">
							{#each resources as r (r.href)}
								<li>
									<a href={r.href} rel={r.href.startsWith('http') ? 'noopener noreferrer' : undefined} target={r.href.startsWith('http') ? '_blank' : undefined}>
										{r.label}
										{#if r.href.startsWith('http')}<span aria-hidden="true">↗</span>{/if}
									</a>
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				{#if tags.length}
					<section class="cp-card cp-card--side" aria-labelledby="cp-tags-title">
						<header class="cp-card__head">
							<h3 id="cp-tags-title">Tags</h3>
						</header>
						<div class="cp-chips">
							{#each tags as tag (tag)}
								<span class="cp-chip">{tag}</span>
							{/each}
						</div>
					</section>
				{/if}
			</aside>
		</div>

		<!-- At the end, so the live demo gets the first screen. -->
		{#if shelfNavigation && (shelfNavigation.previous || shelfNavigation.next)}
			<nav
				class="cp-shelf-nav"
				aria-label={`${shelfNavigation.shelf} component navigation`}
			>
				<p class="cp-shelf-nav__meta">
					<span>Continue exploring</span>
					<b>{shelfNavigation.index} / {shelfNavigation.total}</b>
				</p>
				<div class="cp-shelf-nav__links">
					{#if shelfNavigation.previous}
						<a
							class="cp-shelf-nav__link cp-shelf-nav__link--prev"
							href={shelfNavigation.previous.href}
							aria-label={`Previous ${shelfNavigation.shelf} component: ${shelfNavigation.previous.name}`}
						>
							<span class="cp-shelf-nav__arrow" aria-hidden="true">←</span>
							<span class="cp-shelf-nav__copy">
								<span>Previous</span>
								<b>{shelfNavigation.previous.name}</b>
							</span>
						</a>
					{:else}
						<span class="cp-shelf-nav__placeholder" aria-hidden="true"></span>
					{/if}
					{#if shelfNavigation.next}
						<a
							class="cp-shelf-nav__link cp-shelf-nav__link--next"
							href={shelfNavigation.next.href}
							aria-label={`Next ${shelfNavigation.shelf} component: ${shelfNavigation.next.name}`}
						>
							<span class="cp-shelf-nav__copy">
								<span>Next</span>
								<b>{shelfNavigation.next.name}</b>
							</span>
							<span class="cp-shelf-nav__arrow" aria-hidden="true">→</span>
						</a>
					{:else}
						<span class="cp-shelf-nav__placeholder" aria-hidden="true"></span>
					{/if}
				</div>
			</nav>
		{/if}
	</div>
</article>

<style>
	.cp-page {
		background: var(--bg);
		color: var(--fg);
		font-family: var(--font-sans);
		padding: 56px 0 96px;
	}
	.cp-wrap {
		max-width: var(--container, 1320px);
		margin: 0 auto;
		padding: 0 32px;
	}

	/* ===== Header ===== */
	.cp-head {
		border-bottom: 1px solid var(--border);
		padding-bottom: 32px;
		margin-bottom: 40px;
	}
	.cp-crumb {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-3);
		margin-bottom: 24px;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}
	.cp-crumb a {
		color: var(--fg-3);
		text-decoration: none;
		transition: color var(--dur-fast);
	}
	.cp-crumb a:hover {
		color: var(--fg-1);
	}
	.cp-crumb b {
		color: var(--fg-1);
		font-weight: 500;
	}
	.cp-title {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: clamp(48px, 6vw, 96px);
		line-height: 0.95;
		text-transform: uppercase;
		letter-spacing: 0.005em;
		margin: 0 0 16px;
		color: var(--fg-1);
	}
	.cp-desc {
		font-size: 18px;
		line-height: 1.55;
		color: var(--fg-2);
		max-width: 64ch;
		margin: 0;
	}
	.cp-shelf-nav {
		margin-top: 56px;
		padding-top: 32px;
		border-top: 1px solid var(--border);
		display: grid;
		gap: 12px;
	}
	.cp-shelf-nav__meta {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
	}
	.cp-shelf-nav__meta b {
		color: var(--fg-1);
		font-weight: 500;
	}
	.cp-shelf-nav__links {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	.cp-shelf-nav__link {
		min-width: 0;
		min-height: 92px;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 18px 22px;
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		background: var(--surface);
		color: var(--fg-1);
		text-decoration: none;
		box-shadow: 0 1px 0 rgba(17, 24, 39, 0.04);
		transition:
			border-color var(--dur-fast),
			background var(--dur-fast),
			transform var(--dur-fast);
	}
	.cp-shelf-nav__link:hover {
		border-color: var(--accent);
		background: var(--surface-2);
		transform: translateY(-1px);
	}
	.cp-shelf-nav__link:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	.cp-shelf-nav__link--next {
		justify-content: flex-end;
		text-align: right;
	}
	.cp-shelf-nav__copy {
		display: grid;
		gap: 5px;
		min-width: 0;
	}
	.cp-shelf-nav__copy span {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-3);
	}
	.cp-shelf-nav__copy b {
		min-width: 0;
		font-size: 18px;
		line-height: 1.25;
		color: var(--fg-1);
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.cp-shelf-nav__arrow {
		flex: 0 0 auto;
		width: 40px;
		height: 40px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--accent);
		font-family: var(--font-mono);
		font-size: 22px;
		line-height: 1;
	}
	.cp-shelf-nav__placeholder {
		display: block;
		min-width: 0;
	}
	/* ===== Body ===== */
	.cp-body {
		display: grid;
		grid-template-columns: 1fr 380px;
		gap: 32px;
		align-items: start;
	}
	.cp-main {
		display: grid;
		gap: 24px;
		min-width: 0;
	}
	.cp-side {
		display: grid;
		gap: 16px;
		position: sticky;
		top: 96px;
	}

	/* ===== Card ===== */
	.cp-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--r-3);
		padding: 24px;
		min-width: 0;
		/* Belt-and-braces: clip any demo content that intrinsically wants to be
		   wider than the card (per-component demo wrappers don't always set
		   min-width:0 themselves). Internal scrollers like .codeblock .body
		   keep working because they declare their own overflow-x:auto.
		   contain:paint stops absolutely-positioned descendants (and overflow-clipped
		   content) from contributing to ancestor scrollWidth — without it the
		   document still reports phantom horizontal overflow on mobile even though
		   the content is visually clipped. */
		max-width: 100%;
		box-sizing: border-box;
		/* clip, not hidden: hidden makes this a scroll container, which stops sticky demos sticking. */
		overflow-x: clip;
		contain: paint;
	}
	.cp-card--side {
		padding: 18px 20px;
	}
	.cp-card__head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 16px;
	}
	.cp-card__head h2 {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 28px;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		margin: 0;
		line-height: 1;
		color: var(--fg-1);
	}
	.cp-card__head h3 {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		margin: 0;
		color: var(--fg-3);
		font-weight: 500;
	}
	.cp-eyebrow {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		color: var(--fg-3);
		text-transform: uppercase;
	}

	/* ===== Demo shell ===== */
	.cp-demo {
		padding: 24px 24px 28px;
	}
	.cp-demo__shell {
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		padding: 24px;
		min-height: 320px;
	}
	.cp-demo__placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 280px;
		color: var(--fg-3);
		font-style: italic;
	}

	/* ===== Code blocks ===== */
	/* Install command — small inline pre, copy is handled by <CopyButton /> in the header */
	.cp-install-hint {
		margin: 0 0 0.5rem;
		font-size: 0.85rem;
	}

	.cp-install {
		margin: 0;
		padding: 12px 14px;
		background: var(--tfe-ink);
		color: var(--fg-on-dark, #f6f5f1);
		font-family: var(--font-mono);
		font-size: 12px;
		line-height: 1.5;
		border-radius: var(--r-2);
		max-height: 14rem;
		overflow: auto;
		white-space: pre;
	}
	.cp-install code {
		font: inherit;
		color: inherit;
	}

	.cp-impl-note {
		margin: 12px 0 0;
		color: var(--fg-2);
		font-size: 13px;
		line-height: 1.5;
	}

	.cp-impl-note code {
		font-family: var(--font-mono, ui-monospace, monospace);
		font-size: 0.95em;
	}

	.cp-prose {
		margin: 16px 0 0;
		color: var(--fg-2);
		font-size: 14px;
		line-height: 1.6;
	}

	/* ===== API ===== */
	/* Keep wide prop tables readable without widening the page. */
	.cp-api {
		overflow-x: auto;
	}
	.cp-api :global(table) {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
	}
	.cp-api :global(th),
	.cp-api :global(td) {
		text-align: left;
		padding: 12px 14px;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
	}
	.cp-api :global(th) {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
		font-weight: 500;
		background: var(--surface-2);
	}
	.cp-api :global(code) {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
	}

	/* ===== Logic explainer (renders sibling .md) ===== */
	.cp-explainer__body {
		grid-template-columns: minmax(0, 1fr);
		overflow-wrap: anywhere;
		color: var(--fg-2);
		font-size: 15px;
		line-height: 1.65;
		display: grid;
		gap: 16px;
	}
	/* Headings — page already shows the section title at 28px; doc H2/H3/H4
	   step down so the in-section outline reads cleanly. */
	.cp-explainer :global(h2) {
		font-family: var(--font-display);
		font-size: 20px;
		font-weight: 500;
		letter-spacing: 0.01em;
		text-transform: none;
		color: var(--fg-1);
		margin: 24px 0 0;
		line-height: 1.25;
	}
	.cp-explainer :global(h2:first-child) {
		margin-top: 0;
	}
	.cp-explainer :global(h3) {
		font-family: var(--font-sans);
		font-size: 16px;
		font-weight: 600;
		color: var(--fg-1);
		margin: 16px 0 0;
	}
	.cp-explainer :global(h4) {
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
		margin: 12px 0 0;
	}
	.cp-explainer :global(p) {
		margin: 0;
	}
	.cp-explainer :global(ul),
	.cp-explainer :global(ol) {
		margin: 0;
		padding-left: 22px;
		display: grid;
		gap: 6px;
	}
	.cp-explainer :global(li) {
		line-height: 1.6;
	}
	.cp-explainer :global(a) {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.cp-explainer :global(a:hover) {
		color: var(--accent-strong);
	}
	.cp-explainer :global(strong) {
		color: var(--fg-1);
		font-weight: 600;
	}
	.cp-explainer :global(em) {
		color: var(--fg-1);
	}
	/* Inline code — small, monospace, light bg. Distinct from .cp-install (dark). */
	.cp-explainer :global(code) {
		font-family: var(--font-mono);
		font-size: 13px;
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: var(--r-1);
		color: var(--fg-1);
	}
	/* Code blocks (pseudo-code, ASCII diagrams, snippets). Preserve whitespace
	   so state-flow diagrams render correctly. */
	.cp-explainer :global(pre) {
		margin: 0;
		padding: 16px 18px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--r-2);
		overflow-x: auto;
		font-family: var(--font-mono);
		font-size: 13px;
		line-height: 1.55;
		white-space: pre;
	}
	.cp-explainer :global(pre code) {
		background: transparent;
		padding: 0;
		font: inherit;
		color: inherit;
	}
	/* Tables (props reference, edge cases). */
	.cp-explainer :global(.docs-table-scroll) {
		min-width: 0;
		overflow-x: auto;
	}
	.cp-explainer :global(table) {
		overflow-wrap: normal;
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
	}
	.cp-explainer :global(th),
	.cp-explainer :global(td) {
		text-align: left;
		padding: 10px 12px;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
	}
	.cp-explainer :global(th) {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-3);
		font-weight: 500;
		background: var(--surface-2);
	}
	.cp-explainer :global(blockquote) {
		margin: 0;
		padding: 12px 16px;
		border-left: 3px solid var(--accent);
		background: var(--surface-2);
		border-radius: 0 var(--r-2) var(--r-2) 0;
		color: var(--fg-2);
		font-style: italic;
	}

	/* ===== Sidebar lists ===== */
	.cp-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 8px;
		font-size: 13px;
		color: var(--fg-2);
		line-height: 1.5;
	}
	.cp-list--links a {
		color: var(--accent);
		text-decoration: none;
		font-weight: 500;
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.cp-list--links a:hover {
		color: var(--accent-strong);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.cp-steps {
		list-style: none;
		padding: 0;
		margin: 0 0 16px;
		display: grid;
		gap: 8px;
	}
	.cp-steps li {
		overflow-wrap: anywhere; /* A long web address breaks, rather than running off the edge. */
		display: grid;
		grid-template-columns: 28px 1fr;
		gap: 10px;
		font-size: 13px;
		color: var(--fg-2);
		line-height: 1.5;
	}
	.cp-steps li b {
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 500;
		color: var(--accent);
		letter-spacing: 0.06em;
	}

	/* ===== Chips ===== */
	.cp-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.cp-chip {
		padding: 4px 10px;
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-pill);
		color: var(--fg-2);
		background: var(--surface-2);
	}

	/* ===== Responsive ===== */
	@media (max-width: 1024px) {
		.cp-body {
			grid-template-columns: 1fr;
		}
		.cp-side {
			position: static;
		}
	}
	@media (max-width: 720px) {
		.cp-wrap {
			padding: 0 20px;
		}
		.cp-page {
			padding: 32px 0 64px;
		}
		.cp-card {
			padding: 18px;
		}
		/* A wide example should not stretch every other row in a demo grid. */
		.cp-demo__shell > :global(div) {
			grid-auto-columns: minmax(0, 1fr);
		}
		.cp-demo {
			padding: 12px;
		}
		.cp-demo__shell {
			padding: 12px 0;
			border: 0;
		}
		.cp-card--side {
			padding: 16px 18px;
		}
		.cp-title {
			font-size: clamp(40px, 9vw, 64px);
		}
		.cp-shelf-nav__links {
			grid-template-columns: 1fr;
		}
		.cp-shelf-nav__link {
			min-height: 68px;
		}
		.cp-shelf-nav__link--next {
			justify-content: space-between;
			text-align: left;
		}
	}

	/* Reduced motion: shelf links and breadcrumbs change colour instantly and
	   the 1px hover lift is dropped so nothing nudges under the pointer. */
	/* A small phone zoomed to 200% leaves about 160px. Give nearly all of it to the content. */
	@media (max-width: 240px) {
		.cp-wrap {
			padding: 0 6px;
		}
		.cp-card,
		.cp-demo {
			padding-inline: 6px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cp-crumb a,
		.cp-shelf-nav__link {
			transition: none;
		}
		.cp-shelf-nav__link:hover {
			transform: none;
		}
	}
</style>
