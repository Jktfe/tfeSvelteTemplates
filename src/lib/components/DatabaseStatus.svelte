<!--
/**
 * DatabaseStatus - Visual indicator for database connection state
 *
 * Features:
 * - Clear visual distinction between database, fixture, static, and error states
 * - A small drawn mark for each state: a dot, a ring, a warning triangle or two lines
 * - Ink on paper, with one quiet colour per state (green, gold, brick, grey)
 * - Accessible with ARIA live region for status updates
 * - Responsive sizing for mobile and desktop
 * - Pill-shaped badge design
 * - Zero dependencies
 *
 * Perfect for:
 * - Demo applications showing graceful degradation
 * - Development environments with optional database
 * - Showing users which data source is active
 * - Template projects with optional database-backed demos
 * - Educational examples of resilient architecture
 *
 * Technical Implementation:
 * - Svelte 5 $derived rune for reactive status computation
 * - ARIA live region (role="status") for accessibility
 * - Colour-only CSS transitions for smooth state changes (disabled under
 *   prefers-reduced-motion)
 * - Responsive design with mobile-optimised sizing
 * - Scoped CSS with no external dependencies
 *
 * States:
 * - Database: Green filled dot - Database is active
 * - Fixture: Gold ring - Using demo constants from code
 * - Error: Brick triangle - DB was configured but query failed
 * - Static: Grey double line - Route intentionally uses static demo data
 *
 * @component
 * @example
 * ```svelte
 * <script>
 *   // In +page.server.ts
 *   export const load = async () => {
 *     const usingDatabase = !!process.env.DATABASE_URL;
 *     return { usingDatabase };
 *   };
 * </script>
 *
 * <script>
 *   let { data } = $props();
 * </script>
 *
 * <DatabaseStatus usingDatabase={data.usingDatabase} />
 * ```
 */
-->
<script lang="ts">
	type DataSourceStatus = 'database' | 'fallback' | 'error' | 'static';

	interface Props {
		usingDatabase: boolean;
		source?: DataSourceStatus;
		message?: string;
		class?: string;
	}

	let { usingDatabase, source, message = '', class: className = '' }: Props = $props();

	const status = $derived(source ?? (usingDatabase ? 'database' : 'fallback'));
	const statusClass = $derived(status === 'database' ? 'connected' : status);
	const label = $derived(
		status === 'database'
			? 'Database Connected'
			: status === 'error'
				? 'Database Error - Demo Fixtures'
				: status === 'static'
					? 'Static Demo Data'
					: 'Demo Fixture Data'
	);
</script>

<div class="database-status {statusClass} {className}" role="status" aria-live="polite" title={message}>
	<span class="status-icon" aria-hidden="true">
		<svg viewBox="0 0 16 16" data-mark={status}>
			{#if status === 'database'}
				<circle cx="8" cy="8" r="4.5" fill="currentColor" />
			{:else if status === 'error'}
				<path d="M8 2.5 14.5 13.5h-13ZM8 6.5v3M8 11.5v.1" />
			{:else if status === 'static'}
				<path d="M3 6h10M3 10h10" />
			{:else}
				<circle cx="8" cy="8" r="4.5" />
			{/if}
		</svg>
	</span>
	<span class="status-label">{label}</span>
</div>

<style>
	.database-status {
		color-scheme: light dark;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		border-radius: 9999px;
		font-size: 0.875rem;
		font-weight: 500;
		border: 1px solid;
		/* Only the colours change between states, so only they transition.
		   `transition: all` would also animate padding/font-size when the
		   mobile breakpoint kicks in, which reads as a jarring jiggle. */
		transition:
			background-color 0.3s ease,
			border-color 0.3s ease,
			color 0.3s ease;
	}

	:global([data-theme='light']) .database-status { color-scheme: light; }
	:global([data-theme='dark']) .database-status { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .database-status { color-scheme: light; }

	/* Ink on paper (paper on ink in the dark). Only the edge and the mark
	   take the state's colour, so the badge stays calm beside real content. */
	.database-status {
		background: light-dark(#fbf7ee, #10151f);
		color: light-dark(#10151f, #f4f1ea);
	}

	.database-status.connected {
		border-color: light-dark(#2f6b45, #7fb894);
	}

	.database-status.fallback {
		border-color: light-dark(#a87b2d, #d9b45b);
	}

	/* An error is the one state that should catch the eye: its words change colour too. */
	.database-status.error {
		border-color: light-dark(#9b2c1f, #ef9a8c);
		color: light-dark(#9b2c1f, #ef9a8c);
	}

	.database-status.static {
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

	.connected .status-icon { color: light-dark(#2f6b45, #7fb894); }
	.fallback .status-icon { color: light-dark(#a87b2d, #d9b45b); }
	.static .status-icon { color: light-dark(#5d6472, #b9c0cd); }

	.status-label {
		line-height: 1;
	}

	/* Responsive: Smaller on mobile */
	@media (max-width: 640px) {
		.database-status {
			font-size: 0.75rem;
			padding: 0.375rem 0.75rem;
		}

		.status-icon {
			width: 0.875rem;
			height: 0.875rem;
		}
	}

	/* Reduced motion: state changes swap colours instantly instead of fading. */
	@media (prefers-reduced-motion: reduce) {
		.database-status {
			transition: none;
		}
	}
</style>
