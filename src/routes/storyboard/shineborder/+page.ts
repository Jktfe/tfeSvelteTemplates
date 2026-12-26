import { redirect } from '@sveltejs/kit';

// The storyboard pages are gone. This one was public, so its old links lead to ShineBorder.
export const load = () => redirect(308, '/shineborder');
