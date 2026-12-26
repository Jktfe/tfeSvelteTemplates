<!--
  FlowChart — a flow chart you can edit. Drag boxes around, join them with
  arrows, and type in them. It all works from a keyboard too.

  A box is { id, text, x, y }, where x and y are the middle of the box.
  An arrow is { from, to }, using the ids of two boxes. It can have text too.

  No dependencies beyond Svelte 5.
  Start with <FlowChart bind:boxes bind:arrows />.
-->
<script lang="ts" module>
	export interface FlowBox {
		id: string;
		text: string;
		/** The middle of the box, in pixels from the left of the chart. */
		x: number;
		/** The middle of the box, in pixels from the top of the chart. */
		y: number;
	}

	export interface FlowArrow {
		/** The id of the box it leaves. */
		from: string;
		/** The id of the box it points to. */
		to: string;
		/** Words beside the arrow, such as "yes" or "no". */
		text?: string;
	}

	export interface FlowChartProps {
		boxes: FlowBox[];
		arrows: FlowArrow[];
		/** What the chart is about, for screen readers. */
		label?: string;
	}

	/** Boxes line up on a grid this many pixels apart. */
	const GRID = 8;
	/** Room around the outermost boxes, measured from their middles. */
	const EDGE = 72;
	/** How far a pair of arrows bends, so there and back don't sit on top of each other. */
	const BEND = 28;

	const snap = (place: number) => Math.round(place / GRID) * GRID;
	/** Arrows have no id, but there's only ever one each way between two boxes. */
	const nameOf = (arrow: FlowArrow) => `${arrow.from}→${arrow.to}`;
</script>

<script lang="ts">
	import { tick } from 'svelte';

	let { boxes = $bindable(), arrows = $bindable(), label = 'Flow chart' }: FlowChartProps = $props();

	let paper: HTMLElement;
	let addButton: HTMLElement;
	/** The box or arrow being worked on: a box's id, or an arrow's name. */
	let chosen = $state('');
	/** What's being typed, or undefined when nobody is typing. */
	let draft = $state<string>();
	/** The id of the box a new arrow is leaving. */
	let joining = $state('');
	/** The loose end of an arrow that's being dragged. */
	let looseEnd = $state<{ x: number; y: number }>();
	/** Which finger or mouse is dragging. Until it lets go, nothing else can change the chart. */
	let dragger = $state<number>();
	/** Read out by screen readers. */
	let news = $state('');
	/** How the chart was before each change, for Undo. */
	let past = $state.raw<{ boxes: FlowBox[]; arrows: FlowArrow[] }[]>([]);

	const boxAt = (id: string) => boxes.find((box) => box.id === id);
	const item = $derived(boxAt(chosen) ?? arrows.find((arrow) => nameOf(arrow) === chosen));
	const width = $derived(Math.max(0, ...boxes.map((box) => box.x)) + EDGE);
	const height = $derived(Math.max(0, ...boxes.map((box) => box.y)) + EDGE);

	/** Where to draw each arrow. Its ends come from its boxes, so it can never come loose. */
	const lines = $derived(
		arrows.flatMap((arrow, i) => {
			const start = boxAt(arrow.from);
			const end = boxAt(arrow.to);
			const isRepeat = arrows.findIndex((other) => nameOf(other) === nameOf(arrow)) < i;
			if (!start || !end || isRepeat) return [];

			const across = end.x - start.x;
			const down = end.y - start.y;
			const length = Math.hypot(across, down) || 1;
			const bend = arrows.some((other) => other.from === arrow.to && other.to === arrow.from) ? BEND : 0;
			const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
			// Where the arrowhead goes: the middle, moved sideways if the line bends.
			const x = middle.x - (down / length) * bend;
			const y = middle.y + (across / length) * bend;
			return {
				name: nameOf(arrow),
				text: arrow.text,
				label: `Arrow from ${start.text} to ${end.text}`,
				// A curve only goes half-way towards the point that pulls it, so pull twice as far.
				path: `M${start.x} ${start.y}Q${x * 2 - middle.x} ${y * 2 - middle.y} ${end.x} ${end.y}`,
				x,
				y,
				angle: (Math.atan2(down, across) * 180) / Math.PI,
				sideways: Math.abs(across) > Math.abs(down)
			};
		})
	);

	/** Says where a box leads, for people who can't see the arrows. */
	function leadsTo(id: string) {
		const ways = arrows.flatMap((arrow) => {
			const next = arrow.from === id && boxAt(arrow.to);
			return next ? [(arrow.text ? `${arrow.text}: ` : '') + next.text] : [];
		});
		return ways.length ? `Goes to ${ways.join(', or ')}` : '';
	}

	// Every change makes new lists and leaves the old ones alone. So to undo, we just put them back.
	function remember() {
		past = [...past, { boxes, arrows }];
	}

	function undo() {
		const before = past.at(-1);
		if (!before || dragger !== undefined) return;
		({ boxes, arrows } = before);
		past = past.slice(0, -1);
		joining = '';
		news = `Undone. ${past.length} left.`;
		if (!item) chosen = boxes[0]?.id ?? '';
		focusChosen();
	}

	const buttonFor = (name: string) => paper.querySelector<HTMLElement>(`[data-name="${CSS.escape(name)}"]`);

	async function focusChosen() {
		await tick(); // Wait for it to be on the page.
		(buttonFor(chosen) ?? addButton).focus();
	}

	/** Moves a box, but never past the top or left, where nobody could scroll to it. */
	function move(id: string, x: number, y: number, isNewMove: boolean) {
		const box = boxAt(id);
		const button = buttonFor(id);
		if (!box || !button) return false;
		x = Math.max(snap(x), snap(button.offsetWidth / 2 + GRID));
		y = Math.max(snap(y), snap(button.offsetHeight / 2 + GRID));
		if (x === box.x && y === box.y) return false;
		if (isNewMove) remember();
		boxes = boxes.map((other) => (other.id === id ? { ...other, x, y } : other));
		return true;
	}

	function add(x: number, y: number, from?: string) {
		if (from !== undefined && !boxAt(from)) return;
		remember();
		let number = boxes.length + 1;
		while (boxAt(`box-${number}`)) number++;
		chosen = `box-${number}`;
		// Far enough from the top and left to stay on the paper while someone types.
		boxes = [...boxes, { id: chosen, text: '', x: Math.max(EDGE, snap(x)), y: Math.max(EDGE, snap(y)) }];
		if (from) arrows = [...arrows, { from, to: chosen }];
		draft = '';
	}

	function startJoining() {
		joining = joining ? '' : chosen;
		focusChosen(); // Back to the box, so Tab goes on to the next one, and Escape works in Safari.
	}

	function join(from: string, to: string) {
		joining = '';
		const arrow = { from, to };
		if (!boxAt(from) || from === to || arrows.some((other) => nameOf(other) === nameOf(arrow))) return;
		remember();
		arrows = [...arrows, arrow];
		news = `Joined ${boxAt(from)?.text} to ${boxAt(to)?.text}`;
		chosen = nameOf(arrow); // Ready for words, such as "yes".
		focusChosen();
	}

	function remove() {
		if (!item) return;
		remember();
		news = `Deleted ${item.text || 'it'}`;
		if ('id' in item) {
			const place = boxes.indexOf(item);
			boxes = boxes.filter((box) => box.id !== chosen);
			arrows = arrows.filter((arrow) => arrow.from !== chosen && arrow.to !== chosen);
			chosen = (boxes[place] ?? boxes.at(-1))?.id ?? '';
		} else {
			const { from } = item;
			arrows = arrows.filter((arrow) => nameOf(arrow) !== chosen);
			chosen = from;
		}
		focusChosen();
	}

	function startTyping() {
		if (item) draft = item.text ?? '';
	}

	async function finishTyping() {
		if (draft === undefined || !item) return;
		const text = draft.trim();
		const name = chosen;
		draft = undefined;
		if (text !== (item.text ?? '')) {
			remember();
			boxes = boxes.map((box) => (box.id === name ? { ...box, text } : box));
			arrows = arrows.map((arrow) => (nameOf(arrow) === name ? { ...arrow, text } : arrow));
		}
		await tick();
		const box = boxAt(name);
		if (box) move(name, box.x, box.y, false); // It may have grown past the top.
	}

	function typingKeys(event: KeyboardEvent) {
		event.stopPropagation(); // Ctrl+Z undoes the typing here, as usual.
		// In Japanese or Chinese, the Enter that accepts a word mustn't finish the box. (Safari only says so with 229.)
		if (event.isComposing || event.keyCode === 229) return;
		if (event.key !== 'Escape' && (event.key !== 'Enter' || event.shiftKey)) return;
		event.preventDefault();
		if (event.repeat) return; // They may still be holding the Enter that started it.
		finishTyping();
		focusChosen();
	}

	function keys(event: KeyboardEvent) {
		if (event.key === 'Escape') joining = '';
		if (dragger !== undefined) return;
		if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
			event.preventDefault();
			undo();
		}
		if (!item || event.target !== buttonFor(chosen) || event.ctrlKey || event.metaKey || event.altKey) return;

		// Holding a key down only counts once. Otherwise, holding Delete would clear the whole chart.
		const once = (action: () => void) => event.repeat || action();
		const step = { ArrowLeft: [-GRID, 0], ArrowRight: [GRID, 0], ArrowUp: [0, -GRID], ArrowDown: [0, GRID] }[event.key];
		if (step && 'id' in item) nudge(item, step, !event.repeat); // Holding a key is one move.
		else if (event.key === 'Delete' || event.key === 'Backspace') once(remove);
		else if (event.key === 'Enter' && (!joining || event.repeat)) once(startTyping); // While joining, Enter chooses the box.
		else return;
		event.preventDefault();
	}

	async function nudge(box: FlowBox, [across, down]: number[], isNewMove: boolean) {
		move(box.id, box.x + across, box.y + down, isNewMove);
		await tick();
		buttonFor(box.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
	}

	/** Where the pointer is on the paper. */
	function pointer(event: PointerEvent) {
		const { left, top } = paper.getBoundingClientRect();
		return { x: event.clientX - left, y: event.clientY - top };
	}

	/** The box being dragged: how far its middle is from the pointer, and whether it has moved yet. */
	let held: { x: number; y: number; moved: boolean } | undefined;

	function grab(event: PointerEvent & { currentTarget: HTMLElement }, box: FlowBox) {
		if (event.button !== 0 || joining || dragger !== undefined) return;
		dragger = event.pointerId;
		event.currentTarget.focus({ preventScroll: true });
		event.currentTarget.setPointerCapture(event.pointerId);
		const { x, y } = pointer(event);
		held = { x: box.x - x, y: box.y - y, moved: false };
	}

	function drag(event: PointerEvent, id: string) {
		if (!held || event.pointerId !== dragger) return;
		const { x, y } = pointer(event);
		if (move(id, x + held.x, y + held.y, !held.moved)) held.moved = true;
	}

	function grabDot(event: PointerEvent & { currentTarget: HTMLElement }, id: string) {
		if (event.button !== 0 || dragger !== undefined) return;
		dragger = event.pointerId;
		event.currentTarget.setPointerCapture(event.pointerId);
		chosen = joining = id;
		focusChosen(); // So Escape works.
	}

	function letGo(event: PointerEvent) {
		if (event.pointerId !== dragger) return;
		const end = looseEnd;
		dragger = held = looseEnd = undefined;
		if (!end || !joining) return; // Not an arrow, or only a tap on the dot. Now they can tap the other box.

		const under = document.elementFromPoint(event.clientX, event.clientY);
		const id = under?.closest<HTMLElement>('[data-box]')?.dataset.box;
		const from = joining;
		if (id === from) return; // They hardly moved, so it's still a tap.
		joining = '';
		if (!paper.contains(under)) return;
		if (id) join(from, id);
		else add(end.x, end.y, from);
	}

	/** The browser took over, perhaps to show a menu. */
	function cancelDrag(event: PointerEvent) {
		if (event.pointerId !== dragger) return;
		dragger = held = looseEnd = undefined;
		joining = '';
	}
</script>

{#snippet typing()}
	<textarea
		rows="2"
		aria-label="Words"
		placeholder="Type here"
		bind:value={draft}
		onkeydown={typingKeys}
		onblur={finishTyping}
		{@attach (box: HTMLTextAreaElement) => {
			box.focus();
			box.select();
		}}
	></textarea>
{/snippet}

<svelte:window onpointerup={letGo} onpointercancel={cancelDrag} />

<!-- The keys belong to the buttons inside. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="flow-chart" role="group" aria-label={label} onkeydown={keys}>
	<div class="window">
		<div
			bind:this={paper}
			class="paper"
			role="presentation"
			style:width="{width}px"
			style:height="{height}px"
			onpointerdown={(event) => {
				if (event.target !== paper) return;
				finishTyping();
				chosen = joining = '';
			}}
			onmousedown={(event) => {
				// Safari takes focus away from a button when it's pressed, and then the keys wouldn't work.
				if ((event.target as Element).closest('button')) event.preventDefault();
			}}
		>
			<!-- The lines run from middle to middle, behind the boxes, so nothing has to be measured. -->
			<svg aria-hidden="true">
				{#each lines as line (line.name)}
					<path class={{ picked: line.name === chosen }} d={line.path} />
				{/each}
				{#if looseEnd && joining}
					<path class="picked" d="M{boxAt(joining)?.x} {boxAt(joining)?.y}L{looseEnd.x} {looseEnd.y}" />
				{/if}
			</svg>

			<ul role="list">
				{#each boxes as box (box.id)}
					<li class={['box', { picked: box.id === chosen || box.id === joining }]} data-box={box.id} style:left="{box.x}px" style:top="{box.y}px">
						{#if box.id === chosen && draft !== undefined}
							{@render typing()}
						{:else}
							<button
								type="button"
								data-name={box.id}
								onfocus={() => (chosen = box.id)}
								onclick={() => joining && join(joining, box.id)}
								ondblclick={startTyping}
								onpointerdown={(event) => grab(event, box)}
								onpointermove={(event) => drag(event, box.id)}
							>
								{box.text || '…'}
								<span class="unseen">{leadsTo(box.id)}</span>
							</button>
							<!-- Drag this to another box. With a keyboard, the Join button does the same. -->
							<button
								type="button"
								class="dot"
								tabindex="-1"
								aria-label="Join {box.text}"
								onpointerdown={(event) => grabDot(event, box.id)}
								onpointermove={(event) => {
									if (event.pointerId === dragger && joining) looseEnd = pointer(event);
								}}
							></button>
						{/if}
					</li>
				{/each}
			</ul>

			<ul role="list">
				{#each lines as line (line.name)}
					<li class={['arrow', { picked: line.name === chosen, sideways: line.sideways }]} style:left="{line.x}px" style:top="{line.y}px">
						<button type="button" data-name={line.name} aria-label="{line.label}{line.text ? `: ${line.text}` : ''}" onfocus={() => (chosen = line.name)} onpointerdown={(event) => event.currentTarget.focus()} ondblclick={startTyping}>
							<svg viewBox="-8 -8 16 16" style:rotate="{line.angle}deg"><path d="M-6-6 6 0-6 6z" /></svg>
						</button>
						{#if line.name === chosen && draft !== undefined}
							<div class="words">{@render typing()}</div>
						{:else if line.text}
							<span class="words" aria-hidden="true">{line.text}</span>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<div class="tools" inert={dragger !== undefined}>
		<button bind:this={addButton} type="button" onclick={() => add(boxAt(chosen)?.x ?? EDGE, boxes.length ? height + GRID * 3 : EDGE)}>Add box</button>
		<button type="button" disabled={!item} onclick={startTyping}>Type</button>
		<button type="button" disabled={!boxAt(chosen)} aria-pressed={!!joining} onclick={startJoining}>Join</button>
		<button type="button" disabled={!item} onclick={remove}>Delete</button>
		<button type="button" disabled={!past.length} onclick={undo}>Undo</button>
		<p role="status">{joining ? 'Now choose the box it goes to.' : ''}<span class="unseen">{news}</span></p>
	</div>
</div>

<style>
	.flow-chart {
		color-scheme: light dark;
		--paper: light-dark(#f8fafc, #15181e);
		--dots: light-dark(#d5dce6, #2c323c);
		--box: var(--flow-chart-box, light-dark(#fff3c4, #4a3b17));
		--ink: light-dark(#1e293b, #f8fafc);
		--line: light-dark(#64748b, #94a3b8);
		--picked: light-dark(#2563eb, #7dd3fc);

		border: 1px solid var(--dots);
		border-radius: 0.75rem;
		background: var(--paper);
		color: var(--ink);
		font-size: 0.875rem;
		line-height: 1.3;
	}

	:global([data-theme='light']) .flow-chart {
		color-scheme: light;
	}
	:global([data-theme='dark']) .flow-chart {
		color-scheme: dark;
	}
	:global([data-theme='dark'] [data-theme='light']) .flow-chart {
		color-scheme: light;
	}

	.window {
		overflow: auto;
		border-radius: inherit;
	}

	.paper {
		position: relative;
		min-width: 100%;
		min-height: 12rem;
		background: radial-gradient(var(--dots) 1px, #0000 1.5px) 0 0 / 16px 16px;
	}

	.paper > svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		fill: none;
		stroke: var(--line);
		stroke-width: 2;
	}

	svg .picked {
		stroke: var(--picked);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: absolute;
		translate: -50% -50%; /* x and y are the middle. */
	}

	button,
	textarea {
		box-sizing: border-box;
		margin: 0;
		color: inherit;
		font: inherit;
	}

	.box {
		z-index: 1; /* On top of any long words beside an arrow. */
		width: 7.5rem;
		border-radius: 0.625rem;
		background: var(--box);
		box-shadow:
			0 0 0 1.5px var(--line),
			0 3px 8px rgb(0 0 0 / 0.15);
	}

	.picked {
		z-index: 2;
	}

	.box.picked {
		box-shadow:
			0 0 0 2.5px var(--picked),
			0 6px 16px rgb(0 0 0 / 0.25);
	}

	.box > [data-name],
	textarea {
		display: block;
		width: 100%;
		min-height: 2.5rem;
		padding: 0.625rem 0.5rem;
		border: 0;
		border-radius: inherit;
		background: none;
		text-align: center;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}

	.box > [data-name] {
		scroll-margin: 1rem 1rem 6rem; /* Stop short of the edge, and of the tools at the bottom. */
		cursor: grab;
		touch-action: none; /* A finger drags the box. Anywhere else, it scrolls the page. */
		user-select: none;
		-webkit-user-select: none;
	}

	.box > [data-name]:active {
		cursor: grabbing;
	}

	textarea {
		resize: none;
		field-sizing: content; /* Grows as you type. Older browsers scroll instead. */
		font-size: 1rem; /* Any smaller, and an iPhone zooms in. */
	}

	.dot {
		position: absolute;
		inset: auto 0 -0.875rem;
		width: 1.75rem;
		height: 1.75rem;
		margin-inline: auto;
		padding: 0;
		border: 0.5rem solid #0000; /* Easy to hit, but small to look at. */
		border-radius: 50%;
		background: var(--picked) padding-box;
		cursor: crosshair;
		opacity: 0;
		touch-action: none;
	}

	.box:hover .dot,
	.box.picked .dot {
		opacity: 1;
	}

	.arrow button {
		display: grid;
		width: 1.75rem;
		height: 1.75rem;
		padding: 0.375rem;
		border: 0;
		border-radius: 50%;
		background: none;
		cursor: pointer;
	}

	.arrow svg {
		fill: var(--line);
	}

	.arrow.picked svg {
		fill: var(--picked);
	}

	/* Words go to the right of an arrow, or below one that points sideways. Never to the
	   left or above, where long ones could go past the edge and nobody could scroll to them. */
	.words {
		position: absolute;
		top: 50%;
		left: 100%;
		translate: 0 -50%;
		border-radius: 0.25rem;
		background: var(--paper);
		width: max-content;
		max-width: 6rem;
		font-style: italic;
		overflow-wrap: anywhere;
	}

	.sideways .words {
		top: 85%;
		left: 50%;
		translate: -50% 0;
		text-align: center;
	}

	.words textarea {
		width: 7rem;
		outline: 2px solid var(--picked);
	}

	/* Stays in sight at the bottom of a long chart. */
	.tools {
		position: sticky;
		bottom: 0;
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem;
		border-top: 1px solid var(--dots);
		border-radius: 0 0 0.75rem 0.75rem;
		background: var(--paper);
	}

	.tools button {
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: none;
		cursor: pointer;
	}

	.tools button:disabled {
		opacity: 0.45;
		cursor: default;
	}

	.tools [aria-pressed='true'] {
		border-color: var(--picked);
		color: var(--picked);
	}

	p {
		margin: 0;
	}

	button:focus-visible {
		outline: 2px solid var(--picked);
		outline-offset: 3px;
	}

	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	/* Without JavaScript, the chart can only be read. */
	@media (scripting: none) {
		.tools,
		.dot {
			display: none;
		}
	}
</style>
