import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import AgenticStepper from './AgenticStepper.svelte';

describe('AgenticStepper', () => {
	const mockSteps = [
		{ id: 's1', label: 'Step 1', status: 'done', x: 10, y: 50 },
		{ id: 's2', label: 'Step 2', status: 'processing', x: 50, y: 50 }
	] as any;
	
	const mockPaths = [
		{ from: 's1', to: 's2', active: true }
	];

	it('renders steps and paths correctly', () => {
		const { container } = render(AgenticStepper, {
			props: { steps: mockSteps, paths: mockPaths }
		});
		
		expect(container.textContent).toContain('Step 1');
		expect(container.textContent).toContain('Step 2');
		
		const nodes = container.querySelectorAll('.node-wrapper');
		expect(nodes.length).toBe(2);
		expect(nodes[0].classList.contains('status-done')).toBe(true);
		expect(nodes[1].classList.contains('status-processing')).toBe(true);
	});

	it('accepts custom classes', () => {
		const { container } = render(AgenticStepper, {
			props: { steps: mockSteps, paths: mockPaths, class: 'custom-stepper' }
		});
		const el = container.querySelector('.agentic-stepper');
		expect(el?.classList.contains('custom-stepper')).toBe(true);
	});
});

describe('AgenticStepper edge cases', () => {
	it('handles empty states without breaking', () => {
		const { container } = render(AgenticStepper, {
			props: { steps: [], paths: [] }
		});
		expect(container.querySelectorAll('.node-wrapper').length).toBe(0);
	});

	it('gracefully handles paths between non-existent nodes', () => {
		const { container } = render(AgenticStepper, {
			props: { steps: [], paths: [{ from: 'void', to: 'abyss', active: true }] }
		});
		// Should render without throwing
		expect(container.textContent).toBeDefined();
	});
});
