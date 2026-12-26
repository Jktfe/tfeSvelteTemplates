import { redirect } from '@sveltejs/kit';

// MediaLightboxPro is called Lightbox now. This keeps old links working.
export const load = () => redirect(308, '/lightbox');
