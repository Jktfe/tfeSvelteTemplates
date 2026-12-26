<!--
  SpeedDial — a compact trigger that fans out a handful of labelled actions.
  Use it where one task has several routes, such as attaching a photo, file or link.
  Tab moves through ordinary buttons; Escape closes and returns focus to the trigger.
  The fan takes up no layout space, so leave room for it around the trigger.
  No dependencies beyond Svelte 5. Motion respects the visitor's preference.
  Start with <SpeedDial actions={[{ id: 'photo', label: 'Photo', onclick: addPhoto }]} />.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export type SpeedDialDirection = 'up' | 'down' | 'left' | 'right';
	export type SpeedDialType = 'linear' | 'circle' | 'semi-circle' | 'quarter-circle';

	export interface SpeedDialAction {
		id: string;
		label: string;
		icon?: string | Snippet;
		onclick?: () => void;
		disabled?: boolean;
		class?: string;
	}

	export interface SpeedDialProps {
		actions?: SpeedDialAction[];
		type?: SpeedDialType;
		direction?: SpeedDialDirection;
		/** Spacing in pixels between linear actions, or radius of a radial layout. */
		radius?: number;
		/** Opening delay, in milliseconds, between consecutive actions. */
		transitionDelay?: number;
		disabled?: boolean;
		buttonIcon?: string | Snippet;
		buttonLabel?: string;
		isOpen?: boolean;
		class?: string;
	}
</script>

<script lang="ts">
	let {
		actions = [],
		type = 'linear',
		direction = 'up',
		radius = 80,
		transitionDelay = 24,
		disabled = false,
		buttonIcon = '+',
		buttonLabel = 'Actions',
		isOpen = $bindable(false),
		class: className
	}: SpeedDialProps = $props();

	const panelId = $props.id();
	const unavailable = $derived(disabled || actions.length === 0);
	const expanded = $derived(isOpen && !unavailable);
	const headings: Record<SpeedDialDirection, number> = { up: -90, right: 0, down: 90, left: 180 };

	function position(index: number) {
		const spacing = Number.isFinite(radius) ? Math.max(0, radius) : 80;
		let angle = headings[direction];
		if (type === 'circle') angle += (360 * index) / actions.length;
		if (actions.length > 1) {
			const step = index / (actions.length - 1);
			if (type === 'semi-circle') angle += 180 * (step - 0.5);
			if (type === 'quarter-circle') {
				// With three chips, a little extra room near the endpoint keeps wide labels apart.
				angle += 90 * ((actions.length === 3 && index === 1 ? 0.35 : step) - 1);
			}
		}
		const radians = angle * Math.PI / 180;
		const distance = type === 'linear' ? (index + 1) * spacing : spacing;
		return {
			x: Math.round(Math.cos(radians) * distance),
			y: Math.round(Math.sin(radians) * distance)
		};
	}

	const positions = $derived(actions.map((_, index) => position(index)));

	function close(from?: HTMLButtonElement) {
		isOpen = false;
		from?.closest('.speed-dial')?.querySelector<HTMLButtonElement>('.trigger')?.focus({ preventScroll: true });
	}

	function toggle(button: HTMLButtonElement) {
		if (!expanded) {
			// Safari doesn't focus buttons on click. Keep Escape local to this dial.
			button.focus({ preventScroll: true });
		}
		isOpen = !expanded;
	}

	function keepFocusOnPress(event: MouseEvent) {
		// Safari blurs the focused button on mouse down without focusing the next
		// one. Keep focus inside until click; otherwise focusout removes the actions.
		if (expanded && event.button === 0) event.preventDefault();
	}

	function escape(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
		if (!expanded || event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		close(event.currentTarget);
	}

	function activate(action: SpeedDialAction, button: HTMLButtonElement) {
		if (action.disabled) return;
		close(button);
		// An action may open another surface and choose its own next focus target.
		action.onclick?.();
	}

	function dismissOnOutside(root: HTMLDivElement) {
		if (!expanded) return;
		function outsidePress(event: PointerEvent) {
			if (!event.composedPath().includes(root)) close();
		}
		root.ownerDocument.addEventListener('pointerdown', outsidePress);
		return () => root.ownerDocument.removeEventListener('pointerdown', outsidePress);
	}

	function leave(event: FocusEvent & { currentTarget: HTMLDivElement }) {
		// Tab is never trapped. Let the next control keep focus as the dial closes.
		if (expanded && !event.currentTarget.contains(event.relatedTarget as Node | null)) close();
	}
</script>

<div class={['speed-dial', className]} {@attach dismissOnOutside} onfocusout={leave}>
	<button
		class="trigger"
		type="button"
		disabled={unavailable}
		aria-expanded={expanded}
		aria-controls={panelId}
		onmousedown={keepFocusOnPress}
		onclick={(event) => toggle(event.currentTarget)}
		onkeydown={escape}
	>
		<span class="icon" aria-hidden="true">
			{#if typeof buttonIcon === 'string'}{buttonIcon}{:else}{@render buttonIcon()}{/if}
		</span>
		{buttonLabel}
	</button>
	<div class="actions" id={panelId} hidden={!expanded}>
		{#if expanded}
			{#each actions as action, index (action.id)}
				<button
					type="button"
					class={['action', action.class]}
					disabled={action.disabled}
					style:--x={`${positions[index].x}px`}
					style:--y={`${positions[index].y}px`}
					style:--delay={`${Math.max(0, transitionDelay) * index}ms`}
					onmousedown={keepFocusOnPress}
					onclick={(event) => activate(action, event.currentTarget)}
					onkeydown={escape}
				>
					{#if action.icon}
						<span class="icon" aria-hidden="true">
							{#if typeof action.icon === 'string'}{action.icon}{:else}{@render action.icon()}{/if}
						</span>
					{/if}
					{action.label}
				</button>
			{/each}
		{/if}
	</div>
</div>

<style>
	.speed-dial {
		position: relative;
		display: inline-grid;
		vertical-align: middle;
		color-scheme: light dark;
		font: inherit;
	}

	:global([data-theme='light']) .speed-dial { color-scheme: light; }
	:global([data-theme='dark']) .speed-dial { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .speed-dial { color-scheme: light; }

	button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: .4rem;
		min-inline-size: 44px;
		min-block-size: 44px;
		padding-inline: .75rem;
		border: 1px solid transparent;
		border-radius: 999px;
		font: 650 .82rem / 1.2 system-ui, sans-serif;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 2px solid var(--sd-focus, light-dark(#135c82, #8ee6df));
		outline-offset: 3px;
	}

	button:disabled { opacity: .56; cursor: not-allowed; }

	.trigger {
		background: var(--sd-trigger, light-dark(#155d5c, #99e2d5));
		color: var(--sd-trigger-text, light-dark(#fff, #082523));
	}

	.trigger[aria-expanded='true'] {
		background: var(--sd-trigger-open, light-dark(#104747, #bdf0e8));
	}

	.actions {
		position: absolute;
		inset: 0;
		z-index: 1;
		/* The panel sits over the trigger; only its buttons should catch a press. */
		pointer-events: none;
	}

	.action {
		position: absolute;
		inset-block-start: 50%;
		left: 50%;
		width: max-content;
		translate: -50% -50%;
		transform: translate(var(--x), var(--y));
		background: var(--sd-paper, light-dark(#fff, #232b31));
		border-color: var(--sd-border, light-dark(#b6c8c8, #596871));
		color: var(--sd-text, light-dark(#173739, #e3f3f1));
		box-shadow: 0 4px 14px light-dark(#163d3920, #0006);
		pointer-events: auto;
	}

	.action:hover:not(:disabled) {
		background: var(--sd-hover, light-dark(#e4f5f0, #303f44));
	}

	.icon {
		display: inline-grid;
		place-items: center;
		inline-size: 1.1rem;
		block-size: 1.1rem;
		flex: none;
		font-size: 1.05rem;
	}

	.icon :global(svg) { inline-size: 100%; block-size: 100%; }

	@media (prefers-reduced-motion: no-preference) {
		.action { animation: arrive 240ms cubic-bezier(.2, .75, .3, 1) var(--delay) both; }
		/* A fast typist should always be able to see the focused item immediately. */
		.action:focus { animation: none; }
	}

	@keyframes arrive {
		from { opacity: 0; transform: translate(0, 0) scale(.78); }
		0%, 85% { pointer-events: none; }
	}
</style>
