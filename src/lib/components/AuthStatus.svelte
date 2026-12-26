<!--
  ============================================================
  AuthStatus — Better Auth Configuration Badge
  ============================================================
  WHAT — A pill badge that shows whether Better Auth is configured
  ("Auth Enabled") or the app is running without it ("Auth Offline").

  WHY — Follows the DatabaseStatus component pattern for consistency, so
  demo pages can be honest about which optional services are live.

  FEATURES
  - Clear visual distinction between configured and demo mode
  - A drawn padlock: shut when configured, open when offline
  - Ink on paper, with a green or grey edge
  - Hover tooltip explaining which env vars enable auth

  ACCESSIBILITY
  - Accessible with ARIA live region for status updates
    (role="status", aria-live="polite")
  - Icon is aria-hidden; the text label carries the meaning
  - Reduced motion support

  DEPENDENCIES — Zero. The props type is declared at the top of this file (AuthStatusProps), so the file needs nothing else.

  PERFORMANCE — Three derived strings; negligible.

  USAGE
      <AuthStatus isConfigured={data.isConfigured} />

  PROPS
  | Prop         | Type    | Default  | Description |
  |--------------|---------|----------|-------------|
  | isConfigured | boolean | required | Whether Better Auth is configured |
  | class        | string  | ''       | Additional CSS classes (optional) |
  ============================================================
-->
<script lang="ts">
	// The prop shapes live here, next to the component, so a reader who copies this
	// one file has everything they need. The site's own pages import them from here too.
	export interface AuthStatusProps {
		isConfigured: boolean;
		class?: string;
	}

	let { isConfigured, class: className = '' }: AuthStatusProps = $props();

	const status = $derived(isConfigured ? 'configured' : 'demo-mode');
	const label = $derived(isConfigured ? 'Auth Enabled' : 'Auth Offline');
	const description = $derived(
		isConfigured
			? 'Better Auth is configured and active'
			: 'Set DATABASE_URL and BETTER_AUTH_SECRET to enable authentication'
	);
</script>

<div
	class="auth-status {status} {className}"
	role="status"
	aria-live="polite"
	title={description}
>
	<span class="status-icon" aria-hidden="true">
		<svg viewBox="0 0 16 16" data-mark={isConfigured ? 'locked' : 'open'}>
			<rect x="3.5" y="7" width="9" height="7" rx="1.5" />
			<path d={isConfigured ? 'M5.5 7V5a2.5 2.5 0 0 1 5 0v2' : 'M5.5 7V4.2a2.5 2.5 0 0 1 5 0'} />
			<path d="M8 10v1.5" />
		</svg>
	</span>
	<span class="status-label">{label}</span>
</div>

<style>
	.auth-status {
		color-scheme: light dark;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		border-radius: 9999px;
		font-size: 0.875rem;
		font-weight: 500;
		border: 1px solid;
		transition: all 0.3s ease;
		cursor: help;
	}

	:global([data-theme='light']) .auth-status { color-scheme: light; }
	:global([data-theme='dark']) .auth-status { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .auth-status { color-scheme: light; }

	.auth-status {
		background: light-dark(#fbf7ee, #10151f);
		color: light-dark(#10151f, #f4f1ea);
	}

	.auth-status.configured {
		border-color: light-dark(#2f6b45, #7fb894);
	}

	.auth-status.demo-mode {
		border-color: light-dark(#8b8679, #8a93a6);
	}

	.status-icon {
		display: flex;
		width: 1rem;
		height: 1rem;
	}

	.status-icon svg {
		width: 100%;
		height: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.status-label {
		line-height: 1;
	}

	/* Hover states for better accessibility */
	.auth-status:hover {
		transform: translateY(-1px);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	/* Responsive */
	@media (max-width: 640px) {
		.auth-status {
			font-size: 0.75rem;
			padding: 0.375rem 0.75rem;
		}

		.status-icon {
			width: 0.875rem;
			height: 0.875rem;
		}
	}

	/* Reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.auth-status {
			transition: none;
		}

		.auth-status:hover {
			transform: none;
		}
	}
</style>
