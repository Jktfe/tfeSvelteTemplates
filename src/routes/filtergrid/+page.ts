import { redirect } from '@sveltejs/kit';

// FilterGrid is called ShuffleGrid now. This keeps old links working.
export const load = () => redirect(308, '/shufflegrid');
