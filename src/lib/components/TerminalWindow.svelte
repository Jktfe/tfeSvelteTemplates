<!--
  ============================================================
  TerminalWindow - Animated CLI Simulation
  ============================================================

  🎯 WHAT IT DOES
  Simulates a macOS/Linux terminal window that "types" out a sequence
  of commands and outputs. Perfect for developer tools, CLI landing
  pages, or documentation.

  ✨ FEATURES
  • macOS-style window controls (red, yellow, green dots)
  • Typewriter animation for commands
  • Instant reveal for output/results
  • Support for multiple command sequences
  • Blinking cursor effect

  ♿ ACCESSIBILITY
  • `aria-hidden` on the animated portions
  • Screen-reader friendly fallback block containing the full text
  • Honors prefers-reduced-motion (shows all text instantly)

  📦 DEPENDENCIES
  None. Pure Svelte 5 with timeouts.

  ============================================================
-->

<script lang="ts">
	import { onMount } from 'svelte';

	export type TerminalLine = {
		type: 'command' | 'output' | 'error' | 'llm';
		text: string;
	};

	interface Props {
		title?: string;
		lines: TerminalLine[];
		typingSpeed?: number;
		delayBetweenLines?: number;
	}

	let {
		title = 'bash',
		lines = [],
		typingSpeed = 50,
		delayBetweenLines = 400
	}: Props = $props();

	// State for animation
	let visibleLines = $state<{ type: string; text: string }[]>([]);
	let currentLineIndex = $state(0);
	let currentCharIndex = $state(0);
	let isTyping = $state(false);
	let isThinking = $state(false);
	let reduceMotion = $state(false);

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		
		if (reduceMotion) {
			// Show everything instantly, filter out backspaces
			visibleLines = lines.map(l => ({
				...l,
				text: l.text.replace(/.\x08/g, '') // remove char + backspace
			}));
			currentLineIndex = lines.length;
			return;
		}
		
		// Start animation loop
		animateNext();
	});

	function animateNext() {
		if (currentLineIndex >= lines.length) {
			isTyping = false;
			return;
		}

		const currentLine = lines[currentLineIndex];

		if (currentLine.type === 'command' || currentLine.type === 'llm') {
			isTyping = true;
			if (currentCharIndex === 0) {
				visibleLines = [...visibleLines, { type: currentLine.type, text: '' }];
			}

			if (currentCharIndex < currentLine.text.length) {
				const char = currentLine.text.charAt(currentCharIndex);
				currentCharIndex++;

				// Handle backspace
				if (char === '\b') {
					visibleLines[currentLineIndex].text = visibleLines[currentLineIndex].text.slice(0, -1);
				} else {
					visibleLines[currentLineIndex].text += char;
				}

				// Simulate LLM "thinking" pauses
				if (currentLine.type === 'llm' && Math.random() < 0.05) {
					isThinking = true;
					setTimeout(() => {
						isThinking = false;
						animateNext();
					}, Math.random() * 800 + 400); // Pause for 400-1200ms
				} else {
					setTimeout(animateNext, typingSpeed + (Math.random() * 30 - 15)); // slight jitter
				}
			} else {
				// Finished this line
				currentCharIndex = 0;
				currentLineIndex++;
				setTimeout(animateNext, delayBetweenLines);
			}
		} else {
			// Output or error - show instantly
			isTyping = false;
			visibleLines = [...visibleLines, { ...currentLine }];
			currentLineIndex++;
			setTimeout(animateNext, delayBetweenLines / 2);
		}
	}
</script>

<div class="terminal-container">
	<!-- Screen reader fallback -->
	<div class="sr-only">
		Code snippet for {title}:
		{#each lines as line}
			{line.type === 'command' ? '> ' : ''}{line.text}
		{/each}
	</div>

	<!-- Visual Terminal (Hidden from SRs to avoid stuttered reading during animation) -->
	<div class="terminal-window" aria-hidden="true">
		<div class="terminal-header">
			<div class="window-controls">
				<div class="dot red"></div>
				<div class="dot yellow"></div>
				<div class="dot green"></div>
			</div>
			
			<div class="tabs">
				<div class="tab active">
					<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 17l6-6-6-6M12 19h8"></path></svg>
					{title}
				</div>
			</div>

			<button class="copy-btn" aria-label="Copy code" onclick={() => navigator.clipboard.writeText(lines.map(l => l.text).join('\n'))}>
				<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
			</button>
		</div>
		
		<div class="terminal-body">
			{#each visibleLines as line, i}
				<div class="line {line.type}">
					{#if line.type === 'command'}
						<span class="prompt">$</span>
					{:else if line.type === 'llm'}
						<span class="prompt ai">✨</span>
					{/if}
					<!-- Use @html for syntax highlighting support (assumes text is pre-highlighted, or we could add a simple highlighter) -->
					<span class="text">{@html line.text}</span>
					{#if i === visibleLines.length - 1 && isTyping}
						<span class="cursor {isThinking ? 'thinking' : ''}"></span>
					{/if}
				</div>
			{/each}
			{#if !isTyping && currentLineIndex >= lines.length && !reduceMotion}
				<div class="line command empty">
					<span class="prompt">$</span>
					<span class="cursor"></span>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.terminal-container {
		width: 100%;
		max-width: 600px;
		margin: 0 auto;
	}

	.terminal-window {
		background-color: #0f172a;
		border-radius: 0.75rem;
		border: 1px solid #1e293b;
		overflow: hidden;
		box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.2);
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
	}

	.terminal-header {
		display: flex;
		align-items: center;
		padding: 0.75rem 1rem;
		background-color: #1e293b;
		border-bottom: 1px solid #334155;
		position: relative;
	}

	.window-controls {
		display: flex;
		gap: 0.5rem;
		position: absolute;
	}

	.dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
	}

	.dot.red { background-color: #ef4444; }
	.dot.yellow { background-color: #f59e0b; }
	.dot.green { background-color: #10b981; }

	.tabs {
		display: flex;
		flex: 1;
		margin-left: 1rem;
		gap: 0.25rem;
	}

	.tab {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.25rem 0.75rem;
		background-color: #334155;
		color: #f8fafc;
		font-size: 0.75rem;
		border-radius: 0.375rem;
		border: 1px solid #475569;
		user-select: none;
	}

	.copy-btn {
		background: none;
		border: none;
		color: #94a3b8;
		cursor: pointer;
		display: flex;
		align-items: center;
		padding: 0.25rem;
		border-radius: 0.25rem;
		transition: color 0.2s, background 0.2s;
	}

	.copy-btn:hover {
		color: #f8fafc;
		background: #334155;
	}

	.terminal-body {
		padding: 1.25rem;
		color: #f8fafc;
		font-size: 0.875rem;
		line-height: 1.5;
		min-height: 150px;
	}

	.line {
		display: flex;
		margin-bottom: 0.25rem;
		word-break: break-all;
	}

	.line.output {
		color: #94a3b8;
	}

	.line.error {
		color: #f87171;
	}

	.prompt {
		color: #10b981;
		margin-right: 0.75rem;
		user-select: none;
	}

	.cursor {
		display: inline-block;
		width: 8px;
		height: 1.1em;
		background-color: #f8fafc;
		margin-left: 2px;
		vertical-align: middle;
		animation: blink 1s step-end infinite;
	}

	.cursor.thinking {
		animation: pulse 1s ease-in-out infinite alternate;
		background-color: #818cf8;
	}

	.prompt.ai {
		color: #a78bfa;
		font-size: 0.9em;
	}

	@keyframes blink {
		0%, 100% { opacity: 1; }
		50% { opacity: 0; }
	}

	@keyframes pulse {
		0% { opacity: 0.4; transform: scaleY(0.8); }
		100% { opacity: 1; transform: scaleY(1.1); }
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border-width: 0;
	}
</style>
