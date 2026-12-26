<!--
  ===========================================================
  COLOR PICKER
  ===========================================================
  For a form, you probably want forms/ColorField: it is smaller.
  WHAT — a colour picker that stays open, so you can drag around and watch things change.
  FEATURES — a square (how strong, how bright), a hue slider, a hex box and presets.
  ACCESSIBILITY — arrow keys on the square (Shift for bigger steps); the hue is a
    native range input. A touch that turns into a page scroll changes nothing.
  DEPENDENCIES — none.
  USAGE
    <ColorPicker bind:value={colour} label="Front door" />
  PROPS
    | Prop     | Type     | Default         | Description                    |
    | value    | string   | '#3b82f6'       | The colour, as hex. Bindable.  |
    | swatches | string[] | twelve colours  | Presets. [] hides them.        |
    | label    | string   | 'Colour picker' | Names the group for everyone.  |
  THEMING — --cp-surface, --cp-text, --cp-ring
  ===========================================================
-->
<script lang="ts" module>
	export interface ColorPickerProps {
		/** The colour as hex, such as '#3b82f6'. */
		value?: string;
		/** Preset colours, as hex. */
		swatches?: string[];
		/** Names the picker. */
		label?: string;
	}

	type Hsv = [hue: number, saturation: number, brightness: number];

	// Hue (0–360), saturation and brightness (0–1) to '#rrggbb'.
	function toHex([h, s, v]: Hsv): string {
		const channel = (n: number) => {
			const k = (n + h / 60) % 6;
			const amount = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
			return Math.round(amount * 255).toString(16).padStart(2, '0');
		};
		return `#${channel(5)}${channel(3)}${channel(1)}`;
	}

	// And back. Takes '#abc' or '#aabbcc'; gives null for anything else. A grey has no
	// hue of its own, so it keeps the one you pass in.
	function fromHex(hex: string, hueForGrey: number): Hsv | null {
		let digits = hex.trim().replace(/^#/, '');
		if (digits.length === 3) digits = digits.replace(/./g, '$&$&');
		if (!/^[0-9a-f]{6}$/i.test(digits)) return null;
		const [r, g, b] = [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16) / 255);
		const max = Math.max(r, g, b);
		const range = max - Math.min(r, g, b);
		let h = hueForGrey;
		if (range) {
			const turn = max === r ? (g - b) / range : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
			h = (turn * 60 + 360) % 360;
		}
		return [h, max ? range / max : 0, max];
	}
</script>

<script lang="ts">
	let {
		value = $bindable('#3b82f6'),
		swatches = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#0f172a', '#64748b', '#f8fafc'],
		label = 'Colour picker'
	}: ColorPickerProps = $props();

	// Hex forgets the hue of black, white and grey, so we remember where the controls are.
	let picked = $state.raw<Hsv>([217, 0.76, 0.96]);

	// If `value` was changed from outside, follow it. Otherwise stay where we are.
	const hsv = $derived(toHex(picked) === value.toLowerCase() ? picked : (fromHex(value, picked[0]) ?? picked));
	const [h, s, v] = $derived(hsv);
	const hex = $derived(toHex(hsv));

	function pick(next: Hsv) {
		picked = next;
		value = toHex(next);
	}

	const within = (n: number) => Math.min(1, Math.max(0, n));

	// A finger changes the colour as soon as it lands. If it turns out to be scrolling the
	// page, the browser sends pointercancel, and we put the colour back.
	let before: Hsv = [0, 0, 0];
	const remember = () => (before = [...hsv]);
	const putBack = () => pick(before);

	function drag(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		if (!box.width) return;
		pick([h, within((event.clientX - box.left) / box.width), within(1 - (event.clientY - box.top) / box.height)]);
	}

	function onkeydown(event: KeyboardEvent) {
		const step = event.shiftKey ? 0.1 : 0.02;
		const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		pick([h, within(s + move[0]), within(v + move[1])]);
	}
</script>

<div class="cp" role="group" aria-label={label}>
	<div
		class="cp-square"
		role="slider"
		tabindex="0"
		aria-label="Saturation and brightness"
		aria-valuemin="0"
		aria-valuemax="100"
		aria-valuenow={Math.round(s * 100)}
		aria-valuetext="saturation {Math.round(s * 100)}%, brightness {Math.round(v * 100)}%"
		style:--hue={Math.round(h)}
		onpointerdown={(event) => {
			if (event.button !== 0) return; // not a right or middle click
			remember();
			event.currentTarget.setPointerCapture?.(event.pointerId);
			drag(event);
		}}
		onpointermove={(event) => event.buttons === 1 && drag(event)}
		onpointercancel={putBack}
		{onkeydown}
	>
		<span class="cp-dot" style:left="{s * 100}%" style:top="{(1 - v) * 100}%" style:background={hex}></span>
	</div>

	<input
		class="cp-hue"
		type="range"
		min="0"
		max="360"
		aria-label="Hue"
		value={Math.round(h)}
		onpointerdown={remember}
		onpointercancel={putBack}
		oninput={(event) => pick([event.currentTarget.valueAsNumber, s, v])}
	/>

	<label class="cp-hex">
		<span class="cp-preview" style:background={hex}></span>
		<input
			type="text"
			value={hex}
			maxlength="7"
			spellcheck="false"
			autocomplete="off"
			aria-label="Hex colour value"
			onchange={(event) => {
				const typed = fromHex(event.currentTarget.value, h);
				if (typed) pick(typed);
				event.currentTarget.value = typed ? toHex(typed) : hex;
			}}
		/>
	</label>

	{#if swatches.length}
		<div class="cp-swatches" role="group" aria-label="Preset colours">
			{#each swatches as swatch (swatch)}
				<button
					type="button"
					style:background={swatch}
					aria-label="Select colour {swatch}"
					aria-pressed={swatch.toLowerCase() === hex}
					onclick={() => pick(fromHex(swatch, h) ?? hsv)}
				></button>
			{/each}
		</div>
	{/if}
</div>

<style>
	:global([data-theme='light']) .cp { color-scheme: light; }
	:global([data-theme='dark']) .cp { color-scheme: dark; }
	:global([data-theme='dark'] [data-theme='light']) .cp { color-scheme: light; }

	.cp {
		color-scheme: light dark;
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* or the hex box's natural width widens everything */
		gap: 0.75rem;
		width: 100%;
		max-width: 19rem;
		box-sizing: border-box;
		padding: 0.875rem;
		border: 1px solid light-dark(#d4d4d8, #3f3f46);
		border-radius: 0.75rem;
		background: var(--cp-surface, light-dark(#ffffff, #18181b));
		color: var(--cp-text, light-dark(#18181b, #f4f4f5));
	}

	/* The colours are fixed: white to the chosen hue, then down to black. */
	.cp-square {
		position: relative;
		aspect-ratio: 4 / 3;
		border-radius: 0.5rem;
		background:
			linear-gradient(to top, #000, transparent),
			linear-gradient(to right, #fff, hsl(var(--hue) 100% 50%));
		cursor: crosshair;
		/* A sideways start drags the colour; a swipe up or down scrolls the page. */
		touch-action: pan-y;
	}

	.cp-dot {
		position: absolute;
		width: 1rem;
		height: 1rem;
		border: 2px solid #fff;
		border-radius: 50%;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 40%);
		translate: -50% -50%;
		pointer-events: none;
	}

	.cp-hue {
		appearance: none;
		width: 100%;
		height: 1.25rem;
		margin: 0;
		border-radius: 99px;
		background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
		cursor: pointer;
		touch-action: pan-y;
	}

	.cp-hue::-webkit-slider-thumb {
		appearance: none;
		width: 1.25rem;
		height: 1.25rem;
		border: 4px solid #fff;
		border-radius: 50%;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 40%);
	}

	.cp-hue::-moz-range-thumb {
		width: 0.75rem;
		height: 0.75rem;
		border: 4px solid #fff;
		border-radius: 50%;
		background: transparent;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 40%);
	}

	.cp-hex {
		display: flex;
		gap: 0.5rem;
	}

	.cp-preview {
		flex: none;
		width: 2.25rem;
		border-radius: 0.4rem;
		border: 1px solid light-dark(#d4d4d8, #3f3f46);
	}

	.cp-hex input {
		flex: 1;
		min-width: 0;
		padding: 0.4rem 0.55rem;
		font: 0.9rem ui-monospace, Menlo, monospace;
		color: inherit;
		background: inherit;
		border: 1px solid light-dark(#d4d4d8, #3f3f46);
		border-radius: 0.4rem;
	}

	.cp-swatches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.cp-swatches button {
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		border: 1px solid light-dark(#d4d4d8, #3f3f46);
		border-radius: 0.35rem;
		cursor: pointer;
	}

	.cp-swatches button[aria-pressed='true'] {
		outline: 2px solid var(--cp-text, light-dark(#18181b, #f4f4f5));
		outline-offset: 2px;
	}

	.cp :is(.cp-square, input, button):focus-visible {
		outline: 3px solid var(--cp-ring, light-dark(#2563eb, #60a5fa));
		outline-offset: 2px;
	}
</style>
