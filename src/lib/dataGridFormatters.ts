/**
 * Turns values into words for the tables: money, percentages, days and numbers.
 * Give one to a column as its `formatter`:
 *
 *   { id: 'salary', header: 'Salary', type: 'number', formatter: formatCurrency }
 *
 * These only ever give text, so nobody's data can put HTML on your page. To draw something
 * in a cell, such as a badge, use DataGridBasic's `cell` snippet.
 */

/** Keeps a class name to characters CSS allows. */
function sanitizeClassName(className: string): string {
	return className.replace(/[^a-zA-Z0-9\s_-]/g, '');
}

// ==================================================
// CURRENCY FORMATTERS
// ==================================================

/**
 * Format number as UK currency (£) with thousands separators
 *
 * @param value - Numeric value to format
 * @returns Formatted currency string (e.g., "£75,000")
 *
 * @example
 * formatCurrency(75000) // "£75,000"
 * formatCurrency(1234) // "£1,234"
 * formatCurrency(-5000) // "£-5,000"
 */
export function formatCurrency(value: any): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';
	return `£${num.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

/**
 * Format number as UK currency with 2 decimal places
 *
 * @param value - Numeric value to format
 * @returns Formatted currency string with decimals (e.g., "£75,000.00")
 */
export function formatCurrencyDecimals(value: any): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';
	return `£${num.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format large numbers with K/M abbreviations for UK currency
 * Handles negative numbers correctly
 *
 * @param value - Numeric value to format
 * @returns Compact currency string (e.g., "£75K", "£1.5M", "-£50K")
 *
 * @example
 * formatCurrencyCompact(75000) // "£75K"
 * formatCurrencyCompact(1500000) // "£1.5M"
 * formatCurrencyCompact(850) // "£850"
 * formatCurrencyCompact(-75000) // "-£75K"
 */
export function formatCurrencyCompact(value: any): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';

	const absNum = Math.abs(num);
	const sign = num < 0 ? '-' : '';

	if (absNum >= 1000000) {
		return `${sign}£${(absNum / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
	} else if (absNum >= 1000) {
		return `${sign}£${(absNum / 1000).toFixed(1).replace(/\.0$/, '')}K`;
	}
	return `${sign}£${absNum.toLocaleString('en-GB')}`;
}

// ==================================================
// PERCENTAGE FORMATTERS
// ==================================================

/**
 * Format number as percentage with optional decimal places
 *
 * @param value - Numeric value (0-100 range)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted percentage string (e.g., "75%", "87.5%")
 *
 * @example
 * formatPercentage(75) // "75%"
 * formatPercentage(87.5, 1) // "87.5%"
 */
export function formatPercentage(value: any, decimals: number = 0): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';
	return `${num.toFixed(decimals)}%`;
}

/**
 * Format decimal (0-1) as percentage
 *
 * @param value - Decimal value (0-1 range)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted percentage string
 *
 * @example
 * formatPercentageFromDecimal(0.75) // "75%"
 * formatPercentageFromDecimal(0.875, 1) // "87.5%"
 */
export function formatPercentageFromDecimal(value: any, decimals: number = 0): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';
	return `${(num * 100).toFixed(decimals)}%`;
}

// ==================================================
// DATE FORMATTERS
// ==================================================

/** Reads '2026-06-20' as that day where the reader is, and not as midnight in UTC. */
function toDate(value: any): any {
	if (typeof value !== 'string') return value;
	return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value);
}

/**
 * Format date as DD/MM/YYYY (UK format)
 *
 * @param value - Date object or ISO date string
 * @returns Formatted date string (e.g., "15/03/2020")
 */
export function formatDateUK(value: any): string {
	if (!value) return '—';
	const date = toDate(value);
	if (!(date instanceof Date) || isNaN(date.getTime())) return '—';
	return date.toLocaleDateString('en-GB');
}

/**
 * Format date as relative time (e.g., "2 years ago", "3 months ago")
 * Handles both past and future dates with correct plural/singular grammar
 *
 * @param value - Date object or ISO date string
 * @returns Relative time string
 *
 * @example
 * formatDateRelative('2020-03-15') // "4 years ago"
 * formatDateRelative('2026-03-15') // "in 1 year"
 * formatDateRelative('2025-11-12') // "Tomorrow"
 */
export function formatDateRelative(value: any): string {
	if (!value) return '—';
	const date = toDate(value);
	if (!(date instanceof Date) || isNaN(date.getTime())) return '—';

	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
	const absDays = Math.abs(diffDays);
	const isFuture = diffDays < 0;

	// Today/Yesterday/Tomorrow (same for both past and future)
	if (absDays === 0) return 'Today';
	if (isFuture && absDays === 1) return 'Tomorrow';
	if (!isFuture && absDays === 1) return 'Yesterday';

	// Days (less than a week)
	if (absDays < 7) {
		return isFuture
			? `in ${absDays} day${absDays !== 1 ? 's' : ''}`
			: `${absDays} day${absDays !== 1 ? 's' : ''} ago`;
	}

	// Weeks (less than ~4 weeks / 1 month)
	const weekCount = Math.floor(absDays / 7);
	if (absDays < 28) {
		return isFuture
			? `in ${weekCount} week${weekCount !== 1 ? 's' : ''}`
			: `${weekCount} week${weekCount !== 1 ? 's' : ''} ago`;
	}

	// Months and years (use proper calendar arithmetic)
	const monthsDiff = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
	const absMonths = Math.abs(monthsDiff);

	// Months (less than 12)
	if (absMonths < 12) {
		return isFuture
			? `in ${absMonths} month${absMonths !== 1 ? 's' : ''}`
			: `${absMonths} month${absMonths !== 1 ? 's' : ''} ago`;
	}

	// Years
	const yearsDiff = now.getFullYear() - date.getFullYear();
	const absYears = Math.abs(yearsDiff);
	return isFuture
		? `in ${absYears} year${absYears !== 1 ? 's' : ''}`
		: `${absYears} year${absYears !== 1 ? 's' : ''} ago`;
}

// ==================================================
// NUMBER FORMATTERS
// ==================================================

/**
 * Format number with thousands separators (UK locale)
 *
 * @param value - Numeric value to format
 * @returns Formatted number string (e.g., "1,234,567")
 */
export function formatNumber(value: any): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';
	return num.toLocaleString('en-GB');
}

/**
 * Format number with compact notation (K/M/B)
 * Handles negative numbers correctly
 *
 * @param value - Numeric value to format
 * @returns Compact number string (e.g., "1.5M", "750K", "-50K")
 */
export function formatNumberCompact(value: any): string {
	if (value === null || value === undefined) return '—';
	const num = typeof value === 'number' ? value : parseFloat(value);
	if (isNaN(num)) return '—';

	const absNum = Math.abs(num);
	const sign = num < 0 ? '-' : '';

	if (absNum >= 1000000000) {
		return `${sign}${(absNum / 1000000000).toFixed(1).replace(/\.0$/, '')}B`;
	} else if (absNum >= 1000000) {
		return `${sign}${(absNum / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
	} else if (absNum >= 1000) {
		return `${sign}${(absNum / 1000).toFixed(1).replace(/\.0$/, '')}K`;
	}
	return num.toLocaleString('en-GB');
}

/**
 * Create a function that applies different classes based on value conditions
 *
 * @param conditions - Array of condition configurations
 * @returns Function that returns CSS class names
 *
 * @example
 * cellClass: createConditionalClass([
 *   { condition: (v) => v < 50000, class: 'text-red-600 font-bold' },
 *   { condition: (v) => v >= 50000 && v < 100000, class: 'text-yellow-600' },
 *   { condition: (v) => v >= 100000, class: 'text-green-600 font-bold' }
 * ])
 */
export function createConditionalClass(
	conditions: Array<{ condition: (value: any, row?: any) => boolean; class: string }>
) {
	return (value: any, row?: any): string => {
		const match = conditions.find((c) => c.condition(value, row));
		return match ? sanitizeClassName(match.class) : '';
	};
}
