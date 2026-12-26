import { redirect } from '@sveltejs/kit';

// SegmentedControl replaced LiquidTabBar. This keeps old links working.
export const load = () => redirect(308, '/segmentedcontrol');
