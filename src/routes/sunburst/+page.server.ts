import type { PageServerLoad } from './$types';
import { fromStatic } from '$lib/server/dataSource';

export const load: PageServerLoad = () => {
	const status = fromStatic(null);
	return {
		hunt: {
			name: 'The biscuit hunt',
			children: [
				{ name: 'Hall', color: '#7742a1', children: [
					{ name: 'Boot', value: 8, color: '#61358d' },
					{ name: 'Mat', value: 4, color: '#8352ac' }
				] },
				{ name: 'Den', color: '#006c67', children: [
					{ name: 'Sofa', value: 6, color: '#005752' },
					{ name: 'Rug', value: 4, color: '#087c71' }
				] },
				{ name: 'Shed', color: '#ae401a', children: [
					{ name: 'Pot', value: 5, color: '#96370e' },
					{ name: 'Box', value: 3, color: '#ba4c21' }
				] }
			]
		},
		usingDatabase: status.usingDatabase,
		dataSource: status.source
	};
};
