<!--
  ContextMenu — actions for a file row, picture, or other target.
  Right-click to open at the pointer; tap, Enter, Space, Shift+F10 or
  the ContextMenu key to open beside the trigger. Arrows, Home and End
  move focus, skipping dividers and disabled items. Escape closes it.

  Native popovers dismiss on Escape or an outside click; CSS anchors
  keep the menu at the screen edge. Without anchors it opens at the
  bottom; without popovers it expands in the flow below the trigger.
  The brief entrance respects reduced-motion preferences.

  No dependencies beyond Svelte 5. No layout reads while closed.
  <ContextMenu items={items} onSelect={handleSelect}>My file</ContextMenu>
  Props: items, onSelect, ariaLabel, disabled, class, children.
-->
<script lang="ts" module>
	export type ContextMenuItem =
		| { type: 'divider' }
		| {
				id: string;
				label: string;
				shortcut?: string;
				disabled?: boolean;
				danger?: boolean;
		  };

	export type ContextMenuActionItem = Exclude<ContextMenuItem, { type: 'divider' }>;

	export function isInteractiveItem(item: ContextMenuItem): item is ContextMenuActionItem {
		return !('type' in item && item.type === 'divider');
	}

	/** Wrap to the next enabled action; pass -1 to start at the top. */
	export function nextEnabledIndex(items: ContextMenuItem[], current: number, direction: 1 | -1): number {
		const n = items.length;
		if (n === 0) return -1;
		for (let step = 1; step <= n; step++) {
			const i = ((current + direction * step) % n + n) % n;
			const item = items[i];
			if (isInteractiveItem(item) && !item.disabled) return i;
		}
		return -1;
	}
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';

	type Props = {
		items: ContextMenuItem[];
		onSelect?: (id: string) => void;
		ariaLabel?: string;
		disabled?: boolean;
		class?: string;
		children?: Snippet;
	};

	let {
		items,
		onSelect,
		ariaLabel = 'Context menu',
		disabled = false,
		class: extraClass,
		children
	}: Props = $props();
	const uid = $props.id();
	const menuId = `context-menu-${uid}`;
	const anchor = `--${menuId}`;

	let trigger: HTMLDivElement;
	let menu: HTMLDivElement;
	let invoker: HTMLElement;
	let pressedPointer: number | undefined;
	let lastPointerType: string;
	let pendingContext: MouseEvent | undefined;
	let open = $state(false);
	let point = $state({ x: 0, y: 0 });
	let activeIndex = $state(-1);

	function moveFocus(index: number) {
		activeIndex = index;
		const item = items[index];
		const button = item && isInteractiveItem(item)
			? menu.querySelector<HTMLButtonElement>(`[data-context-menu-item-id="${CSS.escape(item.id)}"]`)
			: null;
		(button ?? menu).focus();
	}

	async function openFrom(target: EventTarget | null, pointer?: MouseEvent) {
		if (disabled || !items.length) return;
		invoker = target instanceof HTMLElement && trigger.contains(target) ? target : trigger;
		const origin = trigger.getBoundingClientRect();
		const targetRect = invoker.getBoundingClientRect();
		point = pointer
			? { x: pointer.clientX - origin.left, y: pointer.clientY - origin.top }
			: { x: targetRect.left - origin.left, y: targetRect.bottom - origin.top };
		open = true;
		await tick();
		if (!open) return;
		menu.togglePopover?.(true);
		moveFocus(nextEnabledIndex(items, -1, 1));
	}

	function close(restoreFocus = true) {
		if (!open) return;
		open = false;
		menu.togglePopover?.(false);
		if (restoreFocus) (invoker.isConnected ? invoker : trigger).focus();
	}

	function syncPopover(event: ToggleEvent) {
		// Native light-dismiss closes the popover first. Keep aria-expanded in
		// sync, without taking focus away from an outside control the user chose.
		if (event.newState === 'closed' && !menu.matches(':popover-open')) {
			close(document.activeElement === document.body || menu.contains(document.activeElement));
		}
	}

	function handleContextMenu(event: MouseEvent) {
		if (disabled || !items.length) return;
		event.preventDefault();
		// Some browsers dispatch contextmenu before pointerup. Opening then
		// lets native light-dismiss close it on the very same pointer gesture.
		if (pressedPointer !== undefined && typeof menu.togglePopover === 'function') pendingContext = event;
		else void openFrom(document.activeElement, event);
	}

	function releasePointer(event: PointerEvent) {
		if (event.pointerId !== pressedPointer) return;
		pressedPointer = undefined;
		const context = pendingContext;
		pendingContext = undefined;
		if (context) void openFrom(document.activeElement, context);
	}

	function ownsActivation(target: EventTarget | null) {
		// Right-click can be shared with nested controls, but normal activation
		// must not also open the menu when someone follows a link or clicks a button.
		return target instanceof Element && target.closest(
			'a[href], button, input, select, textarea, summary, [contenteditable], [tabindex], [role="button"]'
		) === trigger;
	}

	function handleTriggerKeydown(event: KeyboardEvent) {
		if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10') ||
			((event.key === 'Enter' || event.key === ' ') && ownsActivation(event.target))) {
			if (disabled || !items.length) return;
			event.preventDefault();
			if (event.repeat) return; // Still held from choosing something, so don't open it again.
			void openFrom(event.target);
		}
	}

	function handleMenuKeydown(event: KeyboardEvent) {
		const { key } = event;
		if (event.repeat && (key === 'Enter' || key === ' ')) {
			// Still held from opening the menu, so don't choose whatever comes first.
			event.preventDefault();
			return;
		}
		if (key === 'Escape') {
			// The browser would do this for us, but WebKit then shuts a dialog around the menu as well (seen in 2026).
			event.preventDefault();
			close();
			return;
		}
		if (key === 'Tab') {
			// Restore the starting point before default Tab/Shift+Tab continues.
			close();
			return;
		}
		const direction = key === 'ArrowDown' || key === 'Home' ? 1 : -1;
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
		event.preventDefault();
		const from = key === 'Home' ? -1 : key === 'End' ? items.length : activeIndex;
		moveFocus(nextEnabledIndex(items, from, direction));
	}

	function dismissFallback(event: PointerEvent | KeyboardEvent) {
		if (!open || typeof menu.togglePopover === 'function') return;
		if ('key' in event) {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			close();
		} else if (event.target instanceof Node && !menu.contains(event.target) && !trigger.contains(event.target)) {
			close(false);
		}
	}
</script>

<svelte:window
	onpointerdown={dismissFallback}
	onkeydown={dismissFallback}
	onpointerup={releasePointer}
	onpointercancel={releasePointer}
/>

<div class="ctx-root">
	<div
		bind:this={trigger}
		class={['ctx-trigger', extraClass, { 'ctx-trigger-disabled': disabled }]}
		tabindex="0"
		role="button"
		aria-haspopup="menu"
		aria-controls={menuId}
		aria-expanded={open}
		aria-disabled={disabled}
		oncontextmenu={handleContextMenu}
		onpointerdown={(event) => {
			pressedPointer = event.pointerId;
			lastPointerType = event.pointerType;
		}}
		onkeydown={handleTriggerKeydown}
		onclick={(event) => {
			// WebKit can report a touch-generated click as a mouse click.
			const mouse = 'pointerType' in event
				? event.pointerType === 'mouse' && lastPointerType !== 'touch'
				: event.detail > 0 && lastPointerType === 'mouse';
			if (!mouse && ownsActivation(event.target)) {
				void openFrom(trigger);
			}
		}}
	>
		{#if children}{@render children()}{:else}
			<span class="ctx-default-trigger">Open context menu</span>
		{/if}
		<span class="ctx-point" aria-hidden="true" style:anchor-name={anchor}
			style:left={`${point.x}px`} style:top={`${point.y}px`}></span>
	</div>

	<div
		bind:this={menu}
		id={menuId}
		class={['ctx-menu', { open }]}
		hidden={!open}
		popover="auto"
		role="menu"
		aria-orientation="vertical"
		aria-label={ariaLabel}
		tabindex="-1"
		style:position-anchor={anchor}
		ontoggle={syncPopover}
		onkeydown={handleMenuKeydown}
	>
		{#each items as item, index (isInteractiveItem(item) ? `item-${item.id}` : `divider-${index}`)}
			{#if isInteractiveItem(item)}
				<button
					type="button"
					class={['ctx-item', { 'ctx-item-danger': item.danger }]}
					role="menuitem"
					aria-disabled={item.disabled === true}
					data-context-menu-item-id={item.id}
					tabindex="-1"
					disabled={item.disabled}
					onclick={() => { close(); onSelect?.(item.id); }}
				>
					<span class="ctx-item-label">{item.label}</span>
					{#if item.shortcut}<span class="ctx-item-shortcut" aria-hidden="true">{item.shortcut}</span>{/if}
				</button>
			{:else}
				<div class="ctx-divider" role="separator" aria-hidden="true"></div>
			{/if}
		{/each}
	</div>
</div>

<style>
	.ctx-root {
		position: relative;
		display: inline-block;
		max-width: 100%;
		--ctx-bg: Canvas;
		--ctx-fg: CanvasText;
		--ctx-border: ButtonBorder;
		--ctx-muted: GrayText;
		--ctx-active: ButtonFace;
		--ctx-focus: LinkText;
		--ctx-danger: #c33240;
	}
	/* Theme the component's own surfaces without changing slotted content. */
	.ctx-menu, .ctx-default-trigger { color-scheme: light dark; }
	:global([data-theme='light']) :is(.ctx-menu, .ctx-default-trigger) { color-scheme: light; }
	:global([data-theme='dark']) :is(.ctx-menu, .ctx-default-trigger) { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) :is(.ctx-menu, .ctx-default-trigger) { color-scheme: light; }
	@supports (color: light-dark(black, white)) {
		.ctx-menu, .ctx-default-trigger {
			--ctx-bg: light-dark(#fff, #0d0d1a);
			--ctx-fg: light-dark(#182135, #e6e6e6);
			--ctx-border: light-dark(#b6c0d0, #45455c);
			--ctx-muted: light-dark(#526078, #aaaabc);
			--ctx-active: light-dark(#e7eefb, #24243a);
			--ctx-focus: light-dark(#2857b0, #38bdf8);
			--ctx-danger: light-dark(#b22331, #f87171);
		}
	}
	.ctx-point { position: absolute; width: 0; height: 0; pointer-events: none; }

	.ctx-trigger { position: relative; display: inline-block; max-width: 100%; cursor: context-menu; }
	.ctx-trigger-disabled { cursor: not-allowed; opacity: 0.6; }
	.ctx-trigger:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

	.ctx-default-trigger {
		display: inline-block;
		padding: 0.75rem 1.25rem;
		background: var(--ctx-bg);
		border: 1px dashed var(--ctx-border);
		border-radius: 8px;
		color: var(--ctx-fg);
	}

	.ctx-menu {
		display: none;
		box-sizing: border-box;
		width: max-content;
		min-width: min(200px, 100%);
		max-width: min(320px, 100%);
		max-height: min(24rem, 75vh);
		margin: 0.5rem 0 0;
		padding: 0.35rem;
		background: var(--ctx-bg);
		border: 1px solid var(--ctx-border);
		border-radius: 8px;
		box-shadow: 0 12px 40px #0004;
		color: var(--ctx-fg);
		font-size: 0.9rem;
		overflow: auto;
		flex-direction: column;
	}

	.ctx-menu.open { display: flex; }

	/* Popover only: use a bottom tray rather than measure the menu in JS. */
	@supports selector(:popover-open) {
		.ctx-menu[popover]:not(:popover-open) { display: none; }
		.ctx-menu[popover] {
			position: fixed;
			inset: auto 8px 8px;
			min-width: min(200px, calc(100vw - 16px));
			max-width: min(320px, calc(100vw - 16px));
			margin: 0 auto;
		}

		@supports (position-try-fallbacks: flip-block) and (top: anchor(bottom)) {
			.ctx-menu[popover] {
				/* Insets let WebKit flip both axes; position-area can leave the block edge off-screen. */
				inset: anchor(bottom) auto auto anchor(left);
				margin: 0;
				position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline, --tfe-context-fit-screen;
				/* Let the top-layer menu receive clicks beyond the anchor’s clipped parent. */
				position-visibility: always;
			}
		}
	}

	/* A point in the middle of a narrow screen may not fit on either side. */
	@position-try --tfe-context-fit-screen {
		inset: auto 8px 8px;
		margin: 0 auto;
	}

	.ctx-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.55rem 0.75rem;
		background: transparent;
		border: 0;
		border-radius: 4px;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.ctx-item:focus-visible { outline: 2px solid var(--ctx-focus); outline-offset: -2px; }
	.ctx-item:is(:focus, :hover):not(:disabled) { background: var(--ctx-active); }
	.ctx-item:disabled { color: var(--ctx-muted); opacity: 0.7; cursor: not-allowed; }
	.ctx-item-danger:not(:disabled) { color: var(--ctx-danger); }
	.ctx-item-label { overflow-wrap: anywhere; }
	.ctx-item-shortcut { color: var(--ctx-muted); font: 0.8rem monospace; }
	.ctx-divider { flex: 0 0 1px; margin: 0.25rem 0; background: var(--ctx-border); }

	@media (prefers-reduced-motion: no-preference) {
		.ctx-menu.open { animation: ctx-menu-in 120ms ease-out; }
		@keyframes ctx-menu-in { from { opacity: 0; } }
	}
</style>
