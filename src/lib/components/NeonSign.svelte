<!--
  NeonSign: a few words in glowing glass, on a dark wall of their own.

    <NeonSign text="Open" />
    <NeonSign text="Fresh p[l]ants" />    The l has died.

  It stutters as it comes on, the way real ones do, then stays still.
  Copy this file. It needs nothing else. NeonSign.md has the rest.
-->
<script lang="ts" module>
	export interface NeonSignProps {
		/** The words. Put a letter in [brackets] if it no longer lights up. */
		text: string;
		/** Switches the sign on and off. */
		on?: boolean;
	}
</script>

<script lang="ts">
	let { text, on = true }: NeonSignProps = $props();

	// 'Fresh p[l]ants' becomes ['Fresh p', 'l', 'ants'], so every second piece is a dead one.
	const pieces = $derived(text.split(/\[([^[\]]*)\]/));
	const hasDead = $derived(pieces.length > 1);
</script>

<!-- With a dead letter the word is in pieces, so screen readers get it whole from the label. -->
<span class={['neon', { on }]} role={hasDead ? 'img' : undefined} aria-label={hasDead ? pieces.join('') : undefined}>
	{#each pieces as piece, i (i)}{#if i % 2}<span class="dead">{piece}</span>{:else}{piece}{/if}{/each}
</span>

<style>
	.neon {
		--glass: #8d8794; /* A letter with no light in it. */
		--light: #fff;
		--glow:
			0 0 0.08em var(--neon-colour, #ff3aa9), 0 0 0.15em var(--neon-colour, #ff3aa9),
			0 0 0.35em var(--neon-colour, #ff3aa9), 0 0 0.9em var(--neon-colour, #ff3aa9);

		display: inline-block;
		box-sizing: border-box;
		max-width: 100%;
		padding: 0.5em 0.8em;
		border: 1px solid transparent; /* High contrast hides the wall, and shows this instead. */
		border-radius: 0.3em;
		background: var(--neon-wall, #15131a);
		color: var(--glass);
		line-height: 1.3;
		overflow-wrap: anywhere; /* Breaks a word only if it can't fit on a line of its own. */
		print-color-adjust: exact; /* Without its wall, the sign would be white on white paper. */
	}

	.on {
		color: var(--light);
		text-shadow: var(--glow);
	}

	.dead {
		color: var(--glass);
		text-shadow: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.on {
			animation: stutter 1.2s step-end; /* step-end jumps, with no fading in between. */
		}
	}

	/* Two flashes. More than three a second can be dangerous for some people, so please don't
	   add more or make it faster. It starts dark, so pressing a switch quickly can't flash it. */
	@keyframes stutter {
		0% { color: var(--glass); text-shadow: none; }
		33% { color: var(--light); text-shadow: var(--glow); }
		42% { color: var(--glass); text-shadow: none; }
		70% { color: var(--light); text-shadow: var(--glow); }
	}

	/* High contrast takes the glow away, so unlit letters use the computer's own grey. */
	@media (forced-colors: active) {
		.neon {
			--glass: GrayText;
			--light: CanvasText;
		}
	}
</style>
