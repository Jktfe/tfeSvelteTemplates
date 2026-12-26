import { loadTestimonialsWithSource } from '$lib/server/testimonials';
import type { PageServerLoad } from './$types';

/** The quotes on the demo page. Without a database, they come from the examples in constants.ts. */
export const load: PageServerLoad = async () => {
	const { data, usingDatabase, source, message } = await loadTestimonialsWithSource('static');
	return { staticTestimonials: data, usingDatabase, dataSource: source, dataSourceMessage: message };
};
