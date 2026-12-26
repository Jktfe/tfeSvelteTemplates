<!--
  Timeline — what happened, or what's going to, one thing after another. The line
  draws itself as you scroll down.

  With room, it goes down the middle and the cards take turns on each side. In a
  narrow space, they all go on one side. With less motion, or without JavaScript,
  everything is there from the start.

  No dependencies beyond Svelte 5.
  Start with <Timeline items={[{ when: 'Monday', title: 'We do not want a goat' }]} />.
-->
<script lang="ts" module>
	export interface TimelineItem {
		/** A date, a time, or anything else, such as "After lunch". */
		when: string;
		title: string;
		text?: string;
		/** What goes in the circle: a number, or one or two letters. */
		icon?: string;
		href?: string;
		/** Set this to false for things that haven't happened yet. */
		done?: boolean;
	}

	export interface TimelineProps {
		items: TimelineItem[];
	}
</script>

<script lang="ts">
	let { items }: TimelineProps = $props();

	let list: HTMLElement;
	/** Things further down the page wait, and arrive when someone scrolls to them. */
	let progress = $state<('waiting' | 'arrived' | undefined)[]>([]);

	$effect(() => {
		void items.length;
		const watcher = new IntersectionObserver((changes) => {
			for (const { target, isIntersecting } of changes) {
				const i = [...list.children].indexOf(target);
				if (!isIntersecting) progress[i] = 'waiting';
				else {
					if (progress[i] === 'waiting') progress[i] = 'arrived';
					watcher.unobserve(target);
				}
			}
		});
		for (const item of list.children) watcher.observe(item);
		return () => watcher.disconnect();
	});
</script>

<div class="timeline">
	<ol role="list" bind:this={list}>
		{#each items as { when, title, text, icon, href, done }, i (i)}
			<li class={[progress[i], { later: done === false, dotted: items[i + 1]?.done === false }]} style:--i={i}>
				<span class="marker" aria-hidden="true">{icon ?? '•'}</span>
				<div class="tfe-timeline-card">
					<span class="when">{when}{#if done === false}<span class="spoken">, still to come</span>{/if}</span>
					<svelte:element this={href ? 'a' : 'strong'} class="title" {href}>{title}</svelte:element>
					{#if text}<p>{text}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	/* This lets the timeline ask how much room it has, rather than how big the screen is. */
	.timeline {
		container-type: inline-size;
		width: 100%; /* Asking that means it can't get its width from the cards. */
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		align-items: start;
		gap: 0 1rem;
		position: relative;
		padding-bottom: 1.5rem;
	}
	li:last-child {
		padding-bottom: 0;
	}

	/* The line, from the bottom of this marker to the top of the next. */
	li:not(:last-child)::before {
		content: '';
		position: absolute;
		top: 3rem;
		bottom: 0;
		left: 1.375rem;
		border-left: 0.25rem solid var(--timeline-color, #b45309);
		transform-origin: top;
	}
	.dotted:not(:last-child)::before {
		border-left-style: dotted;
	}

	.marker {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		width: 3rem;
		height: 3rem;
		border: 0.25rem solid var(--timeline-color, #b45309);
		border-radius: 50%;
		background: color-mix(in srgb, var(--timeline-color, #b45309) 25%, transparent);
		font-size: 1.25rem;
		line-height: 1;
	}
	.later .marker {
		border-style: dotted;
		background: none;
	}

	/* These are made from the colour of the text, so they suit any page. */
	.tfe-timeline-card {
		padding: 0.75rem 1rem;
		border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
		border-radius: 0.75rem;
		background: color-mix(in srgb, currentColor 5%, transparent);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.later .tfe-timeline-card {
		border-style: dashed;
		background: none;
	}

	.when {
		display: block;
		color: color-mix(in srgb, currentColor 80%, transparent);
		font-size: 0.875rem;
	}
	.title {
		color: inherit;
		font-size: 1.125rem;
		font-weight: 700;
	}
	p {
		margin: 0.25rem 0 0;
	}

	/* Only for screen readers. */
	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@container (min-width: 36rem) {
		li {
			grid-template-columns: minmax(0, 1fr) 3rem minmax(0, 1fr);
		}
		li:not(:last-child)::before {
			left: calc(50% - 0.125rem);
		}
		.marker {
			grid-area: 1 / 2;
		}
		.tfe-timeline-card {
			grid-area: 1 / 3;
			--from: -1.5rem;
		}
		li:nth-child(odd) .tfe-timeline-card {
			grid-area: 1 / 1;
			--from: 1.5rem;
		}
	}

	/* Printing shows everything, wherever someone has scrolled to. */
	@media screen and (prefers-reduced-motion: no-preference) {
		/* The first ones on the screen take turns. After that, each arrives as it's scrolled to. */
		li {
			--delay: calc(var(--i) * 0.3s);
		}
		.arrived {
			--delay: 0.15s;
		}

		.marker {
			animation: pop 0.5s var(--delay) cubic-bezier(0.3, 1.8, 0.6, 1) backwards;
		}
		.tfe-timeline-card {
			animation: slide 0.5s calc(var(--delay) + 0.1s) ease-out backwards;
		}
		li::before {
			animation: draw 0.4s calc(var(--delay) + 0.2s) ease-in-out backwards;
		}

		.waiting .marker,
		.waiting .tfe-timeline-card,
		.waiting::before {
			animation: none;
			opacity: 0;
		}
	}

	@keyframes pop {
		from {
			transform: scale(0);
		}
	}
	@keyframes slide {
		from {
			opacity: 0;
			transform: translateX(var(--from, -1.5rem));
		}
	}
	@keyframes draw {
		from {
			transform: scaleY(0);
		}
	}
</style>
