import { redirect } from '@sveltejs/kit';

// Marquee does what MarqueeDraggable did, with its draggable setting. This keeps old links working.
export const load = () => redirect(308, '/marquee');
