import { redirect } from '@sveltejs/kit';

// PaintChart replaces the old 3D palette. Keep bookmarked demos working.
export const load = () => redirect(308, '/paintchart');
