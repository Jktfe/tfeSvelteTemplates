<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, slide } from 'svelte/transition';

	interface Props {
		/** Unique key for localStorage */
		storageKey?: string;
		class?: string;
	}

	let {
		storageKey = 'tfe-cookie-consent',
		class: className = ''
	}: Props = $props();

	let visible = $state(false);
	let showPreferences = $state(false);
	let bannerEl = $state<HTMLElement | null>(null);
	
	let consent = $state({
		essential: true, // Always true
		analytics: false,
		marketing: false
	});

	onMount(() => {
		const stored = localStorage.getItem(storageKey);
		if (stored) {
			try {
				consent = JSON.parse(stored);
				visible = false;
			} catch (e) {
				visible = true;
			}
		} else {
			visible = true;
		}
	});

	$effect(() => {
		if (visible && bannerEl) {
			bannerEl.focus();
		}
	});

	function saveConsent(newConsent: typeof consent) {
		consent = newConsent;
		localStorage.setItem(storageKey, JSON.stringify(consent));
		visible = false;
	}

	function acceptAll() {
		saveConsent({ essential: true, analytics: true, marketing: true });
	}

	function rejectNonEssential() {
		saveConsent({ essential: true, analytics: false, marketing: false });
	}

	function savePreferences() {
		saveConsent({ ...consent });
	}
</script>

{#if visible}
	<div 
		bind:this={bannerEl} tabindex="-1" class="cookie-banner-overlay" 
		transition:fade={{ duration: 200 }}
		role="dialog" 
		aria-live="polite"
		aria-label="Cookie consent preferences"
	>
		<div class="cookie-banner {className}">
			<div class="banner-header">
				<h3>We use cookies</h3>
				<p>
					We use essential cookies to make our site work. With your consent, we may also use non-essential cookies to improve user experience and analyze website traffic.
				</p>
			</div>

			<details class="preferences-details">
				<summary class="btn btn-ghost manage-summary">Manage Preferences</summary>
				<div class="preferences-panel">
					<label class="pref-item">
						<input type="checkbox" checked disabled />
						<div class="pref-text">
							<strong>Essential</strong>
							<span>Required for the site to function properly.</span>
						</div>
					</label>
					<label class="pref-item">
						<input type="checkbox" bind:checked={consent.analytics} />
						<div class="pref-text">
							<strong>Analytics</strong>
							<span>Help us understand how visitors interact with our website.</span>
						</div>
					</label>
					<label class="pref-item">
						<input type="checkbox" bind:checked={consent.marketing} />
						<div class="pref-text">
							<strong>Marketing</strong>
							<span>Used to deliver relevant advertisements.</span>
						</div>
					</label>
					<button class="btn btn-primary" onclick={savePreferences}>
						Save Preferences
					</button>
				</div>
			</details>

			<div class="banner-actions">
				<div class="primary-actions">
					<button class="btn btn-primary" onclick={rejectNonEssential}>
						Reject All
					</button>
					<button class="btn btn-primary" onclick={acceptAll}>
						Accept All
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>

	.preferences-details {
		width: 100%;
	}
	.manage-summary {
		list-style: none;
		display: inline-block;
		margin-bottom: 1rem;
	}
	.manage-summary::-webkit-details-marker {
		display: none;
	}

	.cookie-banner-overlay {
		position: fixed;
		bottom: 1rem;
		left: 1rem;
		right: 1rem;
		z-index: 9999;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	.cookie-banner {
		background: #1e293b;
		color: #f8fafc;
		border: 1px solid #334155;
		border-radius: 0.75rem;
		padding: 1.5rem;
		width: 100%;
		max-width: 600px;
		box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
		pointer-events: auto;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.banner-header h3 {
		margin: 0 0 0.5rem 0;
		font-size: 1.125rem;
		font-weight: 600;
	}

	.banner-header p {
		margin: 0;
		font-size: 0.875rem;
		color: #94a3b8;
		line-height: 1.5;
	}

	.preferences-panel {
		background: #0f172a;
		border: 1px solid #334155;
		border-radius: 0.5rem;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.pref-item {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		cursor: pointer;
	}
	
	.pref-item input {
		margin-top: 0.25rem;
		accent-color: #3b82f6;
	}
	
	.pref-item input[disabled] {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.pref-text {
		display: flex;
		flex-direction: column;
		font-size: 0.875rem;
	}

	.pref-text strong {
		color: #e2e8f0;
	}

	.pref-text span {
		color: #64748b;
		font-size: 0.75rem;
	}

	.banner-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.primary-actions {
		display: flex;
		gap: 0.5rem;
	}

	.btn {
		padding: 0.5rem 1rem;
		border-radius: 0.375rem;
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-ghost {
		background: transparent;
		border: 1px solid transparent;
		color: #94a3b8;
	}
	.btn-ghost:hover {
		color: #f8fafc;
	}

	.btn-outline {
		background: transparent;
		border: 1px solid #475569;
		color: #e2e8f0;
	}
	.btn-outline:hover {
		background: #334155;
	}

	.btn-primary {
		background: #3b82f6;
		border: 1px solid #3b82f6;
		color: white;
	}
	.btn-primary:hover {
		background: #2563eb;
	}
	
	@media (max-width: 480px) {
		.banner-actions {
			flex-direction: column;
			align-items: stretch;
		}
		.primary-actions {
			flex-direction: column;
		}
	}


</style>
