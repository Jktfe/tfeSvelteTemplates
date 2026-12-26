<!--
  ============================================================
  AgentPromptCopy
  ============================================================

  WHAT
  Generates a structured, click-to-copy "Copy this for your local
  agent" block for any component on the site. Drop it once on a
  component's demo route and a visitor (or another AI agent) gets
  a self-contained instruction block they can paste verbatim into
  their own coding agent to install + use the component.

  WHY
  TFE Svelte Templates is increasingly used as a "click and ship"
  catalogue, including by other agents. The prompt block is the
  bridge between this site and another agent's repo.

  FEATURES
  • Renders a structured prompt: deps, save paths, props, usage
  • One-click copy with success feedback
  • Pure CSS, zero external icon library
  • Respects reduced-motion preferences
  • Works without JS (the <pre> is selectable + readable)

  ACCESSIBILITY
  • Button: real <button>, aria-live region for "Copied!" state
  • Keyboard: Enter/Space copies, focus ring visible
  • Screen readers: code block has role="region" + aria-label

  USAGE
  <AgentPromptCopy
    name="ShineBorder"
    componentPath="src/lib/components/ShineBorder.svelte"
    files={[]}
    demoPath="src/routes/shineborder/+page.svelte"
    deps={[]}
    propsSignature="{ borderRadius?: number; shineColor?: string; duration?: number }"
    usage={`<ShineBorder borderRadius={12}>\n  <button>Click me</button>\n</ShineBorder>`}
  />
  ============================================================
-->

<script lang="ts" module>
	export interface AgentPromptCopyProps {
		/** Component name as it should be imported (PascalCase) */
		name: string;
		/** One-sentence description so the agent knows the intent */
		summary?: string;
		/** Source file path relative to project root, defaults to src/lib/components/<name>.svelte */
		componentPath?: string;
		/** Other files the component imports, as full paths from the project root */
		files?: string[];
		/** Demo page to read for more examples */
		demoPath?: string;
		/** bun add deps required, e.g. ["leaflet"] */
		deps?: string[];
		/** TypeScript signature string for the props object */
		propsSignature?: string;
		/** A working <Component .../> example. Multi-line OK. */
		usage?: string;
		/** Inspiration / provenance line, e.g. "GreenSock pen xxmaNYj" */
		inspiredBy?: string;
		/** Notes for the receiving agent (e.g. "Client-only — wrap in onMount") */
		notes?: string;
		/**
		 * When `true`, drop the outer chrome (background, border, "For your agent"
		 * chip, "Copy this prompt to install …" heading) and render only the
		 * copyable prompt block + a single Copy button. Use when the parent
		 * already owns the section header — e.g. inside ComponentPageShell's
		 * sidebar.
		 */
		compact?: boolean;
	}

	const RAW = 'https://raw.githubusercontent.com/Jktfe/tfeSvelteTemplates/main/';

	export function buildAgentPrompt(input: AgentPromptCopyProps): string {
		const {
			name,
			summary,
			componentPath = `src/lib/components/${name}.svelte`,
			files = [],
			demoPath,
			deps = [],
			propsSignature,
			usage,
			inspiredBy,
			notes
		} = input;

		const lines: string[] = [];
		lines.push(`# Install ${name} into my Svelte 5 project`);
		if (summary) lines.push('', summary);
		// Steps are optional, so number the ones that are here.
		let step = 0;
		const heading = (title: string) => lines.push('', `## ${++step}. ${title}`);

		heading('Install dependencies');
		lines.push(deps.length ? `bun add ${deps.join(' ')}` : '# No external dependencies');

		if (files.length) {
			heading('Save these files');
			lines.push('Keep the same folders, because the files import each other.');
		} else {
			heading('Save this file');
		}
		for (const file of [componentPath, ...files]) lines.push(`- ${RAW}${file}`, `  to ${file}`);

		if (propsSignature) {
			heading('Props');
			lines.push('```ts', propsSignature.trim(), '```');
		}
		if (usage) {
			heading('Usage');
			lines.push('```svelte', usage.trim(), '```');
		}
		if (demoPath) {
			heading('More examples (optional)');
			lines.push(
				`Read ${RAW}${demoPath}`,
				'Do not copy that page: it uses parts of the showcase site.'
			);
		}
		if (notes) {
			lines.push('', '## Notes');
			lines.push(notes.trim());
		}
		if (inspiredBy) {
			lines.push('', `_Inspired by ${inspiredBy}._`);
		}
		return lines.join('\n');
	}
</script>

<script lang="ts">
	import '$lib/styles/prompt-tokens.css';

	let {
		name,
		summary,
		componentPath,
		files = [],
		demoPath,
		deps = [],
		propsSignature,
		usage,
		inspiredBy,
		notes,
		compact = false
	}: AgentPromptCopyProps = $props();

	const prompt = $derived(
		buildAgentPrompt({ name, summary, componentPath, files, demoPath, deps, propsSignature, usage, inspiredBy, notes })
	);

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;

	function fallbackCopy(text: string): boolean {
		if (typeof document === 'undefined') return false;
		const textarea = document.createElement('textarea');
		textarea.value = text;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.left = '-9999px';
		textarea.style.top = '0';
		document.body.appendChild(textarea);
		textarea.select();

		try {
			return document.execCommand('copy');
		} catch {
			return false;
		} finally {
			document.body.removeChild(textarea);
		}
	}

	async function copy() {
		let didCopy = false;
		try {
			if (typeof navigator !== 'undefined' && navigator.clipboard) {
				await navigator.clipboard.writeText(prompt);
				didCopy = true;
			}
		} catch {
			didCopy = false;
		}

		if (!didCopy) {
			didCopy = fallbackCopy(prompt);
		}

		copied = didCopy;
		if (didCopy) {
			if (copyTimer) clearTimeout(copyTimer);
			copyTimer = setTimeout(() => (copied = false), 2200);
		}
	}
</script>

{#if compact}
	<div class="agent-prompt agent-prompt--compact">
		<button
			type="button"
			class="agent-prompt__copy agent-prompt__copy--compact"
			onclick={copy}
			aria-live="polite"
		>
			<svg
				width="14"
				height="14"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				{#if copied}
					<polyline points="3 8 7 12 13 4" />
				{:else}
					<rect x="4" y="4" width="9" height="9" rx="1.5" />
					<path d="M2.5 11V3a1 1 0 0 1 1-1h8" />
				{/if}
			</svg>
			<span>{copied ? 'Copied' : 'Copy install prompt'}</span>
		</button>
		<pre class="agent-prompt__body" role="region" aria-label="Agent install prompt"><code>{prompt}</code></pre>
	</div>
{:else}
	<section class="agent-prompt" aria-label="Copy this for your local agent">
		<header class="agent-prompt__header">
			<div class="agent-prompt__title">
				<span class="agent-prompt__chip">For your agent</span>
				<h3>Copy this prompt to install <code>{name}</code></h3>
			</div>
			<button type="button" class="agent-prompt__copy" onclick={copy} aria-live="polite">
				<svg
					width="14"
					height="14"
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					{#if copied}
						<polyline points="3 8 7 12 13 4" />
					{:else}
						<rect x="4" y="4" width="9" height="9" rx="1.5" />
						<path d="M2.5 11V3a1 1 0 0 1 1-1h8" />
					{/if}
				</svg>
				<span>{copied ? 'Copied' : 'Copy prompt'}</span>
			</button>
		</header>

		<pre class="agent-prompt__body" role="region" aria-label="Agent install prompt"><code>{prompt}</code></pre>
	</section>
{/if}

<style>
	.agent-prompt {
		display: grid;
		gap: var(--prompt-space-3);
		box-sizing: border-box;
		min-width: 0;
		max-width: 100%;
		padding: var(--prompt-space-5);
		border: 1px solid var(--prompt-border-strong);
		border-radius: var(--prompt-radius-md);
		background: var(--prompt-surface-1);
		color: var(--prompt-fg);
		font-family: var(--prompt-font-sans);
		container-type: inline-size;
	}

	/*
	 * Compact variant — strip the outer chrome (no padding, no border,
	 * no background) so the parent container (e.g. ComponentPageShell's
	 * sidebar card) owns the framing. Renders only the code body and a
	 * single full-width copy button so the "For your agent" section
	 * doesn't double-up its title.
	 */
	.agent-prompt--compact {
		display: grid;
		gap: 8px;
		padding: 0;
		border: 0;
		background: transparent;
		font-family: var(--font-sans, var(--prompt-font-sans));
	}
	/*
	 * Muted compact copy button — quiet by default so it doesn't
	 * compete with the actual content (component name, demo, code).
	 * Only the hover state hints at the brand accent.
	 */
	.agent-prompt__copy--compact {
		justify-self: stretch;
		width: 100%;
		justify-content: center;
		padding: 8px 12px;
		font-size: 12px;
		font-weight: 500;
		border-radius: var(--r-2, 4px);
		background: transparent;
		color: var(--fg-2, #4a5158);
		border: 1px solid var(--border-strong, #cfcfcf);
	}
	.agent-prompt__copy--compact:hover {
		background: var(--surface-2, #f6f6f6);
		color: var(--fg-1, #111315);
		border-color: var(--fg-3, #777e85);
		transform: none;
		box-shadow: none;
	}

	/*
	 * In compact mode, the parent (e.g. ComponentPageShell sidebar) is
	 * already a paper card. Use the page surface tokens instead of the
	 * standalone ink slab so the prompt body doesn't look like a "black
	 * inset" floating in the paper card.
	 */
	.agent-prompt--compact .agent-prompt__body {
		background: var(--surface-2, #f6f6f6);
		color: var(--fg-1, #111315);
		border: 1px solid var(--border, #e8e8e8);
		font-family: var(--font-mono, var(--prompt-font-mono));
		font-size: 12px;
		padding: 12px 14px;
		max-height: 280px;
		/* Muted Firefox scrollbar */
		scrollbar-color: var(--border-strong, #cfcfcf) transparent;
	}
	.agent-prompt--compact .agent-prompt__body::-webkit-scrollbar {
		width: 8px;
		height: 8px;
	}
	.agent-prompt--compact .agent-prompt__body::-webkit-scrollbar-track {
		background: transparent;
	}
	.agent-prompt--compact .agent-prompt__body::-webkit-scrollbar-thumb {
		border: 2px solid transparent;
		background-clip: padding-box;
		background-color: var(--border-strong, #cfcfcf);
		border-radius: 999px;
	}
	.agent-prompt--compact .agent-prompt__body::-webkit-scrollbar-thumb:hover {
		background-color: var(--fg-3, #777e85);
	}

	.agent-prompt__header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--prompt-space-3);
		flex-wrap: wrap;
	}

	.agent-prompt__title {
		display: grid;
		gap: var(--prompt-space-2);
		min-width: 0;
	}

	.agent-prompt__chip {
		justify-self: start;
		padding: 2px 10px;
		border-radius: var(--prompt-radius-pill);
		background: var(--prompt-accent-soft);
		color: var(--prompt-accent);
		font-size: var(--prompt-text-xs);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.agent-prompt__title h3 {
		margin: 0;
		font-size: var(--prompt-text-md);
		font-weight: 700;
		color: var(--prompt-fg-strong);
		line-height: 1.3;
	}

	.agent-prompt__title code {
		padding: 0 6px;
		border-radius: var(--prompt-radius-xs);
		background: var(--prompt-surface-2);
		font-family: var(--prompt-font-mono);
		font-size: 0.95em;
	}

	.agent-prompt__copy {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 8px 14px;
		border: 1px solid transparent;
		border-radius: var(--prompt-radius-pill);
		background: var(--prompt-accent);
		color: var(--prompt-accent-ink);
		font: inherit;
		font-size: var(--prompt-text-sm);
		font-weight: 600;
		cursor: pointer;
		transition:
			background var(--prompt-duration-fast) var(--prompt-ease-out),
			transform var(--prompt-duration-fast) var(--prompt-ease-out),
			box-shadow var(--prompt-duration-fast) var(--prompt-ease-out);
	}

	.agent-prompt__copy:hover {
		background: var(--prompt-accent-hover);
		transform: translateY(-1px);
		box-shadow: var(--prompt-shadow-glow);
	}

	.agent-prompt__copy:focus-visible {
		outline: 2px solid var(--prompt-accent);
		outline-offset: 2px;
	}

	.agent-prompt__body {
		box-sizing: border-box;
		min-width: 0;
		max-width: 100%;
		margin: 0;
		padding: var(--prompt-space-4);
		border-radius: var(--prompt-radius-sm);
		background: var(--prompt-surface-ink);
		color: var(--prompt-fg-on-ink);
		font-family: var(--prompt-font-mono);
		font-size: 0.82rem;
		line-height: 1.55;
		overflow-x: auto;
		white-space: pre;
		max-height: 360px;
		overflow-y: auto;
		scrollbar-color: color-mix(in srgb, var(--prompt-accent), transparent 35%) var(--prompt-surface-ink-1);
		scrollbar-width: thin;
	}

	.agent-prompt__body code {
		display: block;
		min-width: max-content;
		font: inherit;
		color: inherit;
	}

	.agent-prompt__body::-webkit-scrollbar {
		width: 10px;
		height: 10px;
	}

	.agent-prompt__body::-webkit-scrollbar-track {
		background: var(--prompt-surface-ink-1);
		border-radius: var(--prompt-radius-pill);
	}

	.agent-prompt__body::-webkit-scrollbar-thumb {
		border: 2px solid var(--prompt-surface-ink-1);
		border-radius: var(--prompt-radius-pill);
		background: color-mix(in srgb, var(--prompt-accent), var(--prompt-fg-on-ink) 18%);
	}

	.agent-prompt__body::-webkit-scrollbar-thumb:hover {
		background: var(--prompt-accent);
	}

	@media (prefers-reduced-motion: reduce) {
		.agent-prompt__copy {
			transition: none;
		}
		.agent-prompt__copy:hover {
			transform: none;
		}
	}

	@container (max-width: 520px) {
		.agent-prompt__header {
			flex-direction: column;
		}
		.agent-prompt__copy {
			align-self: flex-start;
		}
	}
</style>
