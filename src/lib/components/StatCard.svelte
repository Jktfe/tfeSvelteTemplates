<!--
  StatCard: a name, a number, and whether the change is good news.

    <StatCard title="Revenue" value="£12,450" delta="8.2%" deltaLabel="vs last week" />
    <StatCard title="Errors" value={47} delta="-23%" good="down" />

  Copy this file. It needs nothing else. StatCard.md has the rest.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface StatCardProps {
		/** What the number is. */
		title: string;
		/** The number. A number gets commas; text is shown just as you wrote it. */
		value?: string | number;
		/** How it has changed: '8.2%', '-3', '+£40', or a plain number. A minus sign means down. */
		delta?: string | number | null;
		/** A few words after the change: 'vs last week'. */
		deltaLabel?: string;
		/** Which way is good news. Use 'down' for things like errors and costs. */
		good?: 'up' | 'down';
		/** Whose commas and full stops to use for a number. */
		locale?: string;
		/** Shown in place of value, for a CountUp or anything else. */
		children?: Snippet;
	}
</script>

<script lang="ts">
	let { title, value = '', delta, deltaLabel = '', good = 'up', locale = 'en-GB', children }: StatCardProps = $props();

	// The same words on the server and in the browser, wherever either of them is.
	const shown = $derived(typeof value === 'number' ? value.toLocaleString(locale) : value);

	const change = $derived.by(() => {
		// A database may send a number, or nothing at all.
		const text = typeof delta === 'number' ? (Number.isFinite(delta) ? delta.toLocaleString(locale) : '') : (delta?.trim() ?? '');
		// Only a change if it starts with a number, after any sign and currency mark: not "new in 2024".
		const number = text.match(/^[+\-−–—]?\s*\p{Sc}?\s*[+\-−–—]?(\.?\d[\d.,]*)/u)?.[1];
		if (!number) return { text };
		if (!/[1-9]/.test(number)) return { text: 'No change' };
		// A keyboard types one minus sign, Intl another, and word processors swap in longer dashes.
		const way = /^\D*[-−–—]/.test(text) ? 'down' : 'up';
		return { text: text.replace(/^(\D*?)[+\-−–—]/, '$1'), way, good: way === good };
	});
</script>

<div class="stat-card">
	<p class="title">{title}</p>
	<p class="value">
		{#if children}{@render children()}{:else}{shown}{/if}
	</p>
	{#if change.text || deltaLabel}
		<p class="footer">
			{#if change.text}
				<span class={['change', change.way && (change.good ? 'good' : 'bad')]}>
					<!-- The arrow is for eyes and the word is for ears, so each hears it once. -->
					{#if change.way}
						<span aria-hidden="true">{change.way === 'up' ? '↑' : '↓'}</span>
						<span class="unseen">{change.way === 'up' ? 'Up' : 'Down'}</span>
					{/if}
					{change.text}
					<!-- A mark, because not everybody can tell green from red. -->
					{#if change.way}<span aria-hidden="true">{change.good ? '✓' : '✕'}</span>{/if}
				</span>
			{/if}
			{#if deltaLabel}<span class="label">{deltaLabel}</span>{/if}
			{#if change.way}<span class="unseen">({change.good ? 'good' : 'bad'})</span>{/if}
		</p>
	{/if}
</div>

<style>
	/* Light or dark: data-theme if the page sets one, otherwise the system. */
	:global([data-theme='light']) .stat-card { color-scheme: light; }
	:global([data-theme='dark']) .stat-card { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .stat-card { color-scheme: light; }

	.stat-card {
		color-scheme: light dark;
		position: relative; /* Keeps the unseen words inside a box that scrolls. */
		min-width: 0;
		padding: 1.25em min(1.25em, 6%); /* Less at the sides when room is short. */
		background: light-dark(#fff, #111827);
		color: light-dark(#0f172a, #f8fafc);
		border: 1px solid light-dark(#e2e8f0, #1f2937);
		border-radius: 0.75em;
		overflow-wrap: anywhere;
		font-variant-numeric: tabular-nums;
	}

	p {
		margin: 0;
	}

	.title,
	.label {
		color: light-dark(#52627a, #a5b4c8);
	}

	.title {
		font-size: 0.8em;
		font-weight: 600;
	}

	.value {
		margin: 0.2em 0;
		/* Smaller when text is large and the screen narrow, so a long number isn't split. */
		font-size: min(1.9em, max(11vw, 1em));
		font-weight: 700;
		line-height: 1.2;
	}

	.footer {
		font-size: 0.85em;
	}

	.change {
		font-weight: 600;
		margin-right: 0.35em;
	}

	.good {
		color: light-dark(#15803d, #4ade80);
	}

	.bad {
		color: light-dark(#b91c1c, #f87171);
	}

	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
