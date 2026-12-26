import { redirect } from '@sveltejs/kit';

// CommandK replaced CommandPalette. This keeps old links working.
export const load = () => redirect(308, '/commandk');
