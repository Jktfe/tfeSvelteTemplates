import { redirect } from '@sveltejs/kit';

// Location is now the second tab of the Maps section. This keeps old links working.
export const load = () => redirect(308, '/maps/location');
