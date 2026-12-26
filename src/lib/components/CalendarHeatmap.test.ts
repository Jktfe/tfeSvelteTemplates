import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import CalendarHeatmap from './CalendarHeatmap.svelte';

// Sample data for testing
const sampleData = [
	{ date: '2024-01-15', value: 5 },
	{ date: '2024-01-16', value: 10 },
	{ date: '2024-01-17', value: 0 },
	{ date: '2024-02-01', value: 8 },
	{ date: '2024-02-14', value: 15 }
];

// Fixed date range for consistent testing
const testStartDate = new Date(2024, 0, 1);
const testEndDate = new Date(2024, 2, 31);

describe('CalendarHeatmap', () => {
	// First things first - does it render at all?
	it('renders without crashing', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		expect(container).toBeTruthy();
	});

	// Should have container with correct class
	it('has container element', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const wrapper = container.querySelector('.calendar-heatmap-container');
		expect(wrapper).toBeInTheDocument();
	});

	it('starts with one tab stop on the latest day', () => {
		const { container } = render(CalendarHeatmap, { data: sampleData, startDate: testStartDate, endDate: testEndDate });
		const stops = container.querySelectorAll('button[tabindex="0"]');
		expect(stops).toHaveLength(1);
		expect(stops[0]).toHaveAccessibleName(/31 Mar 2024/);
	});

	// Container should have role="region"
	it('container has role="region"', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const region = container.querySelector('[role="region"]');
		expect(region).toBeInTheDocument();
	});

	// Container should have aria-label
	it('container has aria-label', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const region = container.querySelector('[aria-label="Activity calendar heatmap"]');
		expect(region).toBeInTheDocument();
	});

	// Should render calendar cells
	it('renders calendar cells', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const cells = container.querySelectorAll('.calendar-cell');
		expect(cells.length).toBeGreaterThan(0);
	});

	// Calendar cells should have role="button"
	it('cells have role="button"', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const buttons = container.querySelectorAll('button.calendar-cell');
		expect(buttons.length).toBeGreaterThan(0);
	});

	// Cells should have aria-label with date and value
	it('cells have aria-label', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const cellWithLabel = container.querySelector('.calendar-cell[aria-label="15 Jan 2024: 5"]');
		expect(cellWithLabel).toBeInTheDocument();
	});

	// Should show month labels by default
	it('shows month labels by default', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const monthLabels = container.querySelectorAll('.month-label');
		expect(monthLabels.length).toBeGreaterThan(0);
	});

	// Should hide month labels when showMonthLabels=false
	it('hides month labels when showMonthLabels=false', () => {
		const { container } = render(CalendarHeatmap, {
			props: {
				data: sampleData,
				startDate: testStartDate,
				endDate: testEndDate,
				showMonthLabels: false
			}
		});
		const monthLabels = container.querySelectorAll('.month-label');
		expect(monthLabels.length).toBe(0);
	});

	// Should show weekday labels by default
	it('shows weekday labels by default', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const weekdayLabels = container.querySelectorAll('.weekday-label');
		expect(weekdayLabels.length).toBe(7);
	});

	// Should hide weekday labels when showWeekLabels=false
	it('hides weekday labels when showWeekLabels=false', () => {
		const { container } = render(CalendarHeatmap, {
			props: {
				data: sampleData,
				startDate: testStartDate,
				endDate: testEndDate,
				showWeekLabels: false
			}
		});
		const weekdayLabels = container.querySelectorAll('.weekday-label');
		expect(weekdayLabels.length).toBe(0);
	});

	// Should show legend by default
	it('shows legend by default', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const legend = container.querySelector('.legend');
		expect(legend).toBeInTheDocument();
	});

	// Legend should have "Less" and "More" labels
	it('legend has Less and More labels', () => {
		render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		expect(screen.getByText('Less')).toBeInTheDocument();
		expect(screen.getByText('More')).toBeInTheDocument();
	});

	// Should hide legend when showLegend=false
	it('hides legend when showLegend=false', () => {
		const { container } = render(CalendarHeatmap, {
			props: {
				data: sampleData,
				startDate: testStartDate,
				endDate: testEndDate,
				showLegend: false
			}
		});
		const legend = container.querySelector('.legend');
		expect(legend).not.toBeInTheDocument();
	});

	// Legend should have colour cells
	it('legend has colour cells', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const legendCells = container.querySelectorAll('.legend-cell');
		expect(legendCells.length).toBe(5); // Default 5 levels
	});

	// Should render with empty data
	it('renders with empty data', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: [], startDate: testStartDate, endDate: testEndDate }
		});
		expect(container).toBeTruthy();
		// Should still have cells (just all empty)
		const cells = container.querySelectorAll('.calendar-cell');
		expect(cells.length).toBeGreaterThan(0);
	});

	// Custom class should be applied
	it('applies custom class', () => {
		const { container } = render(CalendarHeatmap, {
			props: {
				data: sampleData,
				startDate: testStartDate,
				endDate: testEndDate,
				class: 'my-custom-class'
			}
		});
		const wrapper = container.querySelector('.calendar-heatmap-container.my-custom-class');
		expect(wrapper).toBeInTheDocument();
	});

	it('keeps a zero different from missing data and only reports recorded counts', async () => {
		const clicks: number[] = [];
		render(CalendarHeatmap, {
			data: sampleData, startDate: testStartDate, endDate: testEndDate,
			onCellClick: (_date: string, value: number) => clicks.push(value)
		});
		await fireEvent.click(screen.getByLabelText('17 Jan 2024: 0'));
		expect(screen.getByText('17 Jan 2024: 0')).toBeInTheDocument();
		await fireEvent.click(screen.getByLabelText('18 Jan 2024 · No data'));
		expect(screen.getByText('18 Jan 2024 · No data')).toBeInTheDocument();
		expect(clicks).toEqual([0]);
	});

	it('remembers the 31st through leap February and stops at the boundaries', async () => {
		const { container } = render(CalendarHeatmap, { data: sampleData, startDate: testStartDate, endDate: testEndDate });
		const back = screen.getByLabelText('Previous month');
		const next = screen.getByLabelText('Next month');
		const active = () => container.querySelector('[tabindex="0"]');
		await fireEvent.click(back);
		expect(active()).toHaveAccessibleName(/29 Feb 2024/);
		await fireEvent.click(back);
		await fireEvent.click(back);
		expect(active()).toHaveAccessibleName(/31 Jan 2024/);
		expect(back).toHaveAttribute('aria-disabled', 'true');
		await fireEvent.click(next);
		expect(active()).toHaveAccessibleName(/29 Feb 2024/);
		await fireEvent.click(next);
		expect(active()).toHaveAccessibleName(/31 Mar 2024/);
		expect(next).toHaveAttribute('aria-disabled', 'true');
	});

	it('includes 365 days by default, counting the final day once', () => {
		const { container } = render(CalendarHeatmap, { data: [], endDate: testEndDate });
		expect(container.querySelectorAll('.calendar-cell')).toHaveLength(365);
	});

	it('handles reversed boundaries without empty buttons', () => {
		render(CalendarHeatmap, { data: [], startDate: testEndDate, endDate: testStartDate });
		expect(screen.getByText('No days in this range.')).toBeInTheDocument();
	});

	// Tooltip should not be visible initially
	it('tooltip is hidden initially', () => {
		const { container } = render(CalendarHeatmap, {
			props: { data: sampleData, startDate: testStartDate, endDate: testEndDate }
		});
		const tooltip = container.querySelector('.tooltip');
		expect(tooltip).not.toBeInTheDocument();
	});
});

it('includes the final day even when the range starts later in the day', () => {
	const { container } = render(CalendarHeatmap, { props: {
		data: [{ date: '2026-06-20', value: 8 }],
		startDate: new Date(2026, 5, 19, 15), endDate: new Date(2026, 5, 20)
	} });
	expect(container.querySelector('[aria-label="20 Jun 2026: 8"]')).toBeTruthy();
});

it('keeps all 366 dates paired with their counts across clock changes', () => {
	const data = Array.from({ length: 366 }, (_, i) => ({
		date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
		value: i * 17 % 43
	}));
	const { container } = render(CalendarHeatmap, {
		data, startDate: new Date(2024, 0, 1, 18), endDate: new Date(2024, 11, 31, 3)
	});
	const labels = Array.from(container.querySelectorAll('.calendar-cell'), cell => cell.getAttribute('aria-label'));
	const format = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
	expect(labels).toEqual(data.map(day => `${format.format(new Date(day.date))}: ${day.value}`));
});
