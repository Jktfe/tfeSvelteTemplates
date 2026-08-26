<!--
  ============================================================
  AgenticStepper - Non-linear AI Workflow Visualizer
  ============================================================

  🎯 WHAT IT DOES
  Replaces the traditional linear 1-2-3 step wizard with a fluid, 
  branching "neural routing" path. Designed specifically for UI
  where an AI agent might dynamically skip steps, branch off, or
  process tasks in parallel.

  ✨ FEATURES
  • SVG path morphing between nodes
  • Dynamic "pulse" dots traveling along the active path
  • Auto-layout of nodes in a non-linear format
  • Reactive states (waiting, processing, done, skipped)

  📦 DEPENDENCIES
  None. Svelte 5 + CSS animations.
  ============================================================
-->

<script lang="ts">
	export type AgentStep = {
		id: string;
		label: string;
		status: 'waiting' | 'processing' | 'done' | 'skipped';
		x: number; // 0 to 100 percentage
		y: number; // 0 to 100 percentage
	};

	export type AgentPath = {
		from: string;
		to: string;
		active: boolean; // Is data currently flowing here?
	};

	interface Props {
		steps: AgentStep[];
		paths: AgentPath[];
		class?: string;
	}

	let {
		steps = [],
		paths = [],
		class: className = ''
	}: Props = $props();

	// Helper to find step by ID
	function getStep(id: string) {
		return steps.find(s => s.id === id);
	}

	// Generate SVG path string between two nodes
	function generatePathD(fromStep: AgentStep | undefined, toStep: AgentStep | undefined) {
		if (!fromStep || !toStep) return '';
		
		const x1 = fromStep.x;
		const y1 = fromStep.y;
		const x2 = toStep.x;
		const y2 = toStep.y;

		// Create a smooth bezier curve between points
		const dx = Math.abs(x2 - x1) * 0.5;
		return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
	}
</script>

<div class="agentic-stepper {className}">
	<!-- SVG Layer for connections and data flow -->
	<svg class="connections" preserveAspectRatio="none" viewBox="0 0 100 100">
		<defs>
			<linearGradient id="flow-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
				<stop offset="0%" stop-color="#3b82f6" stop-opacity="0.2" />
				<stop offset="50%" stop-color="#8b5cf6" stop-opacity="1" />
				<stop offset="100%" stop-color="#3b82f6" stop-opacity="0.2" />
			</linearGradient>
			
			<filter id="glow">
				<feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
				<feMerge>
					<feMergeNode in="coloredBlur"/>
					<feMergeNode in="SourceGraphic"/>
				</feMerge>
			</filter>
		</defs>

		{#each paths as path}
			{@const fromStep = getStep(path.from)}
			{@const toStep = getStep(path.to)}
			{@const d = generatePathD(fromStep, toStep)}
			
			<!-- Base connection line -->
			<path 
				class="connection-line" 
				class:active={path.active}
				class:completed={fromStep?.status === 'done' && toStep?.status === 'done'}
				class:skipped={fromStep?.status === 'skipped' || toStep?.status === 'skipped'}
				{d} 
			/>

			<!-- Flowing data pulse if active -->
			{#if path.active && fromStep && toStep}
				<circle class="data-pulse" r="1.5" fill="#c4b5fd" filter="url(#glow)">
					<animateMotion 
						dur="1.5s" 
						repeatCount="indefinite" 
						path={d} 
						calcMode="spline"
						keySplines="0.4 0 0.2 1"
						keyTimes="0;1"
					/>
				</circle>
			{/if}
		{/each}
	</svg>

	<!-- HTML Layer for Node UI (better a11y & text rendering) -->
	<div class="nodes-container">
		{#each steps as step}
			<div 
				class="node-wrapper status-{step.status}" 
				style="left: {step.x}%; top: {step.y}%;"
				aria-current={step.status === 'processing' ? 'step' : undefined}
				aria-label="Step {step.label} is {step.status}"
			>
				<div class="node">
					{#if step.status === 'done'}
						<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
							<polyline points="20 6 9 17 4 12"></polyline>
						</svg>
					{:else if step.status === 'skipped'}
						<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
							<line x1="5" y1="12" x2="19" y2="12"></line>
						</svg>
					{:else if step.status === 'processing'}
						<span class="processing-dot"></span>
					{/if}
				</div>
				<span class="node-label">{step.label}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.agentic-stepper {
		position: relative;
		width: 100%;
		min-height: 200px;
		background: #0f172a;
		border-radius: 1.5rem;
		overflow: visible;
		padding: 2rem;
		box-sizing: border-box;
	}

	.connections {
		position: absolute;
		top: 2rem; left: 2rem; right: 2rem; bottom: 2rem;
		width: calc(100% - 4rem);
		height: calc(100% - 4rem);
		overflow: visible;
		z-index: 1;
	}

	.connection-line {
		fill: none;
		stroke: #334155;
		stroke-width: 0.5;
		transition: stroke 0.5s ease;
	}

	.connection-line.completed {
		stroke: #3b82f6;
		opacity: 0.5;
	}

	.connection-line.skipped {
		stroke: #334155;
		stroke-dasharray: 2 2;
	}

	.connection-line.active {
		stroke: url(#flow-gradient);
		stroke-width: 0.75;
	}

	.nodes-container {
		position: absolute;
		top: 2rem; left: 2rem; right: 2rem; bottom: 2rem;
		z-index: 2;
	}

	.node-wrapper {
		position: absolute;
		transform: translate(-50%, -50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.node {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: #1e293b;
		border: 2px solid #475569;
		display: flex;
		align-items: center;
		justify-content: center;
		color: white;
		transition: all 0.3s ease;
		box-shadow: 0 0 0 4px #0f172a;
	}

	.node-label {
		color: #94a3b8;
		font-size: 0.75rem;
		font-weight: 500;
		white-space: nowrap;
		transition: color 0.3s ease;
	}

	/* Status specific styling */
	.status-done .node {
		background: #3b82f6;
		border-color: #3b82f6;
	}
	.status-done .node-label {
		color: #f1f5f9;
	}

	.status-skipped .node {
		background: transparent;
		border-color: #475569;
		border-style: dashed;
		color: #64748b;
	}

	.status-processing .node {
		border-color: #a78bfa;
		background: #1e293b;
		box-shadow: 0 0 0 4px #0f172a, 0 0 15px rgba(167, 139, 250, 0.4);
	}
	.status-processing .node-label {
		color: #a78bfa;
	}

	.processing-dot {
		width: 8px;
		height: 8px;
		background: #a78bfa;
		border-radius: 50%;
		animation: pulse-node 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
	}

	@keyframes pulse-node {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.5; transform: scale(0.8); }
	}

	@media (prefers-reduced-motion: reduce) {
		.data-pulse { display: none; }
		.processing-dot { animation: none; }
	}
</style>
