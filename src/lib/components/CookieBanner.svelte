<!--
  CookieBanner — asks before you use cookies, and remembers the answer.

  Saying no is as easy as saying yes: the two buttons are the same size and colour.
  Nothing is switched on until somebody agrees. That part is up to you, in onchoose.

  No dependencies beyond Svelte 5.
  Start with:
    <CookieBanner onchoose={(choice) => { if (choice.analytics) startAnalytics(); }} />
-->
<script lang="ts" module>
	export interface CookieChoice {
		/** Always true, as the site needs these to work. */
		essential: boolean;
		analytics: boolean;
		marketing: boolean;
	}

	export interface CookieBannerProps {
		/** The name the answer is saved under, in the visitor's browser. */
		storageKey?: string;
		/** Called with the choice when it is made, and again on each later visit. */
		onchoose?: (choice: CookieChoice) => void;
		class?: string;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	let { storageKey = 'tfe-cookie-consent', onchoose, class: className = '' }: CookieBannerProps = $props();

	let visible = $state(false);
	let analytics = $state(false);
	let marketing = $state(false);

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
			// Only a real set of choices counts as an answer.
			if (typeof saved?.analytics === 'boolean' && typeof saved.marketing === 'boolean') {
				onchoose?.({ essential: true, analytics: saved.analytics, marketing: saved.marketing });
				return;
			}
		} catch {
			// Storage is blocked or the answer is damaged, so ask.
		}
		visible = true;
	});

	function choose(analytics: boolean, marketing: boolean) {
		const choice = { essential: true, analytics, marketing };
		visible = false;
		try {
			localStorage.setItem(storageKey, JSON.stringify(choice));
		} catch {
			// Storage is blocked, so we'll ask again next visit.
		}
		onchoose?.(choice);
	}
</script>

{#if visible}
	<!-- A region, not a dialog: the page still works, so we leave the keyboard where it is. -->
	<section class={['tfe-cookies', className]} aria-label="Cookie consent" transition:fade={{ duration: 200 }}>
		<h3>
			<!-- A biscuit, with a bite out of it. -->
			<svg viewBox="0 0 48 48" aria-hidden="true">
				<path d="M26 6a18 18 0 1 0 16 18a7 7 0 0 1-8-6a8 8 0 0 1-8-12Z" />
				<path d="M17 18v.1M15 29v.1M25 25v.1M26 35v.1M34 30v.1" class="tfe-cookies-chips" />
			</svg>
			We use cookies
		</h3>
		<p>
			Some of them keep this site working. If you agree, we’d also like to use some to see how the site is used,
			and to choose which adverts to show you.
		</p>

		<details>
			<summary>Manage Preferences</summary>
			<label>
				<input type="checkbox" checked disabled />
				<span><strong>Essential</strong> Keep the site working. These are always on.</span>
			</label>
			<label>
				<input type="checkbox" bind:checked={analytics} />
				<span><strong>Analytics</strong> Show us which pages people use.</span>
			</label>
			<label>
				<input type="checkbox" bind:checked={marketing} />
				<span><strong>Marketing</strong> Choose which adverts you see.</span>
			</label>
			<button type="button" onclick={() => choose(analytics, marketing)}>Save Preferences</button>
		</details>

		<!-- Keep these two alike, so neither looks like the right answer. -->
		<div class="tfe-cookies-answers">
			<button type="button" onclick={() => choose(false, false)}>Reject All</button>
			<button type="button" onclick={() => choose(true, true)}>Accept All</button>
		</div>
	</section>
{/if}

<style>
	.tfe-cookies {
		--tfe-cookies-background: var(--cookies-background, #10151f);
		--tfe-cookies-text: var(--cookies-text, #f4f1ea);
		--tfe-cookies-accent: var(--cookies-accent, #d9b45b);
		color-scheme: light; /* White tick boxes, which are easy to see on ink and on paper. */
		position: fixed;
		right: 1rem;
		bottom: max(1rem, env(safe-area-inset-bottom)); /* Clear of the bar at the bottom of an iPhone. */
		left: 1rem;
		z-index: 9999;
		box-sizing: border-box;
		max-width: 36rem;
		max-height: calc(100vh - 2rem);
		max-height: calc(100dvh - 2rem); /* On a low screen it scrolls inside itself. */
		margin: 0 auto;
		padding: 1.25rem;
		overflow-y: auto;
		border: 1px solid var(--tfe-cookies-accent);
		border-radius: 0.5rem;
		background: var(--tfe-cookies-background);
		color: var(--tfe-cookies-text);
		box-shadow: 0 1rem 2rem rgb(0 0 0 / 0.35);
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	h3 {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin: 0 0 0.5rem;
		color: inherit;
		font: 400 1.5rem / 1.15 Georgia, serif;
		letter-spacing: normal;
		text-transform: none;
	}
	svg {
		flex: none;
		width: 2.25rem;
		fill: none;
		stroke: var(--tfe-cookies-accent);
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tfe-cookies-chips {
		stroke-width: 3;
	}
	p {
		margin: 0;
		color: inherit;
	}

	details {
		margin: 0.5rem 0;
	}
	details[open] {
		margin-bottom: 1.25rem;
	}
	summary {
		width: fit-content;
		padding: 0.6rem 0;
		text-decoration: underline;
		text-decoration-color: var(--tfe-cookies-accent);
		text-underline-offset: 0.3em;
		cursor: pointer;
	}
	label {
		display: flex;
		gap: 0.75rem;
		padding: 0.6rem 0;
		border-top: 1px solid var(--tfe-cookies-accent);
		cursor: pointer;
	}
	label:has(:disabled) {
		cursor: default;
	}
	input {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: 0.1rem 0 0;
		accent-color: var(--tfe-cookies-accent);
	}
	strong {
		display: block;
	}

	.tfe-cookies-answers {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	button {
		width: 100%;
		min-height: 44px;
		margin: 0;
		padding: 0.5rem 0.25rem;
		border: 1px solid var(--tfe-cookies-accent);
		border-radius: 0.375rem;
		background: var(--tfe-cookies-accent);
		color: var(--tfe-cookies-background);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	@media (hover: hover) {
		button:hover {
			filter: brightness(1.12);
		}
	}
	:is(button, summary, input):focus-visible {
		outline: 3px solid var(--tfe-cookies-text);
		outline-offset: 2px;
	}
</style>
