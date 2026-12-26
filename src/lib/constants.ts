/**
 * Shared constants for the CardStack template project
 *
 * This file contains all shared constant values to ensure consistency
 * across the application and prevent duplication.
 */

	import type { Card, Testimonial, ExpandingCardData, LinkPreview, Employee, GanttTask } from '$lib/types';



	import type { SunburstNode } from '$lib/components/Sunburst.svelte';

	import type { RadialClusterNode } from '$lib/components/RadialCluster.svelte';

	import type { Folder, FileItem } from '$lib/components/FolderFiles.svelte';
	import type { MapMarker, LatLng } from '$lib/components/MapMarkers.svelte';
	import type { BentoItem } from '$lib/components/BentoGrid.svelte';
	import type { FloatingDockItem } from '$lib/components/FloatingDock.svelte';
import type { EditorData } from './components/Editor.svelte';
import type { CalendarDataPoint } from './components/CalendarHeatmap.svelte';

/** CardStack fixtures for when the database is unavailable. */
export const FALLBACK_CARDS: Card[] = [
	{
		title: 'Mountain Vista',
		content:
			'Breathtaking views from the highest peaks, where the air is crisp and the horizon endless.',
		image: '/img/cardstack/mountain-vista.webp'
	},
	{
		title: 'Ocean Waves',
		content: 'The rhythmic dance of waves meeting shore, a timeless symphony of nature.',
		image: '/img/cardstack/ocean-waves.webp'
	},
	{
		title: 'Forest Path',
		content: 'Wandering through ancient woods, where sunlight filters through emerald canopies.',
		image: '/img/cardstack/forest-path.webp'
	},
	{
		title: 'Desert Dunes',
		content: 'Golden sands sculpted by wind, creating an ever-changing landscape of beauty.',
		image: '/img/cardstack/desert-dunes.webp'
	},
	{
		title: 'City Lights',
		content: 'Urban brilliance illuminating the night, a testament to human achievement.',
		image: '/img/cardstack/city-lights.webp'
	},
	{
		title: 'Northern Lights',
		content:
			"Aurora borealis painting the sky with ethereal colours, nature's greatest light show.",
		image: '/img/cardstack/northern-lights.webp'
	}
];

/**
 * Fallback testimonial data for when database is unavailable
 * Used by Marquee component demos when DATABASE_URL is not configured
 *
 * Kept in sync with database/schema_v2.sql seed data
 */
export const FALLBACK_TESTIMONIALS: Testimonial[] = [
	// Static marquee testimonials
	{
		name: 'Sarah Chen',
		role: 'Product Designer',
		company: 'TechCorp',
		quote: 'These components saved us weeks of development time. Absolutely brilliant!',
		avatar: '👩‍💼',
		category: 'static'
	},
	{
		name: 'James Rodriguez',
		role: 'Engineering Lead',
		company: 'StartupXYZ',
		quote: 'Clean, performant, and beautifully designed. Exactly what we needed.',
		avatar: '👨‍💻',
		category: 'static'
	},
	{
		name: 'Emily Watson',
		role: 'Frontend Developer',
		company: 'DesignStudio',
		quote: 'The TypeScript support and documentation are top-notch. Highly recommend!',
		avatar: '👩‍🎨',
		category: 'static'
	},
	{
		name: 'Michael Park',
		role: 'CTO',
		company: 'InnovateLabs',
		quote: 'Production-ready components that just work. Our team loves them!',
		avatar: '👨‍💼',
		category: 'static'
	},
	{
		name: 'Lisa Thompson',
		role: 'UI Engineer',
		company: 'CloudSystems',
		quote: 'Responsive, accessible, and easy to customise. Perfect for our projects.',
		avatar: '👩‍🔬',
		category: 'static'
	},
	// Interactive/draggable marquee testimonials
	{
		name: 'Alex Morgan',
		role: 'UX Designer',
		company: 'TechFlow',
		quote: 'The drag interaction is incredibly smooth and intuitive!',
		avatar: '👨‍💼',
		category: 'interactive'
	},
	{
		name: 'Sophia Chen',
		role: 'Product Manager',
		company: 'InnovateHub',
		quote: 'Users love being able to control the marquee speed themselves.',
		avatar: '👩‍💻',
		category: 'interactive'
	},
	{
		name: 'Marcus Johnson',
		role: 'Developer',
		company: 'CodeCraft',
		quote: 'Easy to implement and the momentum feels natural.',
		avatar: '👨‍🔬',
		category: 'interactive'
	},
	{
		name: 'Emma Wilson',
		role: 'Marketing Lead',
		company: 'BrandBoost',
		quote: 'Perfect for showcasing content in an engaging way!',
		avatar: '👩‍💼',
		category: 'interactive'
	}
];

/**
 * Fallback expanding card data for when database is unavailable
 * Used by ExpandingCard component demos when DATABASE_URL is not configured
 *
 * Kept in sync with database/schema_v2.sql seed data
 */
export const FALLBACK_EXPANDING_CARDS: ExpandingCardData[] = [
	{
		heading: 'The view from the top',
		compactText: 'Four hours up',
		expandedText:
			'You will be told it is worth it for the whole climb, mostly by people who are not carrying anything. Then the cloud drops below you, everyone goes quiet, and it is.',
		imageSrc: '/img/cardstack/mountain-vista.webp',
		imageAlt: 'Snowy peaks above a sea of cloud',
		bgColor: '#fbf7ee',
		category: 'nature'
	},
	{
		heading: 'The sea, again',
		compactText: 'It has not stopped',
		expandedText:
			'We watched one wave come in, then another, to see if it would do anything different. Two hours later the chips were cold and nobody wanted to leave.',
		imageSrc: '/img/cardstack/ocean-waves.webp',
		imageAlt: 'A wave breaking on a pale beach, seen from above',
		bgColor: '#e8ecf0',
		category: 'nature'
	},
	{
		heading: 'The short cut',
		compactText: 'Ten minutes, he said',
		expandedText:
			'It is a lovely path. The light comes through the trees, the ground is soft, and after the third identical clearing you stop asking how much further.',
		imageSrc: '/img/cardstack/forest-path.webp',
		imageAlt: 'A path between tall trees with sun coming through',
		bgColor: '#eef0e6',
		category: 'nature'
	},
	{
		heading: 'No shade whatsoever',
		compactText: 'Bring the hat',
		expandedText:
			'From the car park the rocks look close. They are not close. They stay exactly the same size for an hour, and then all at once they are enormous.',
		imageSrc: '/img/cardstack/desert-dunes.webp',
		imageAlt: 'Red rock towers across a desert plain',
		bgColor: '#f4ead2',
		category: 'nature'
	}
];

/**
 * Fallback link preview data for when database is unavailable
 * Used by LinkImageHover component demos when DATABASE_URL is not configured
 *
 * Kept in sync with database/schema_v2.sql seed data
 */
export const FALLBACK_LINK_PREVIEWS: LinkPreview[] = [
	// City links
	{
		text: 'Mumbai',
		href: 'https://en.wikipedia.org/wiki/Mumbai',
		imageSrc: '/img/demo/mumbai.svg',
		imageAlt: 'Mumbai City',
		category: 'cities'
	},
	{
		text: 'New York',
		href: 'https://en.wikipedia.org/wiki/New_York_City',
		imageSrc: '/img/demo/new-york.svg',
		imageAlt: 'New York City',
		category: 'cities'
	},
	{
		text: 'Tokyo',
		href: 'https://en.wikipedia.org/wiki/Tokyo',
		imageSrc: '/img/demo/tokyo.svg',
		imageAlt: 'Tokyo City',
		category: 'cities'
	},
	{
		text: 'London',
		href: 'https://en.wikipedia.org/wiki/London',
		imageSrc: '/img/demo/london.svg',
		imageAlt: 'London City',
		category: 'cities'
	},
	// Nature links
	{
		text: 'Mount Everest',
		href: 'https://en.wikipedia.org/wiki/Mount_Everest',
		imageSrc: '/img/demo/everest.svg',
		imageAlt: 'Mount Everest peak',
		category: 'nature'
	},
	{
		text: 'Amazon Rainforest',
		href: 'https://en.wikipedia.org/wiki/Amazon_rainforest',
		imageSrc: '/img/demo/rainforest.svg',
		imageAlt: 'Amazon Rainforest canopy',
		category: 'nature'
	},
	{
		text: 'Great Barrier Reef',
		href: 'https://en.wikipedia.org/wiki/Great_Barrier_Reef',
		imageSrc: '/img/demo/barrier-reef.svg',
		imageAlt: 'Great Barrier Reef coral',
		category: 'nature'
	}
];

/**
 * Fallback editor data for when database is unavailable
 * Used by Editor component CRUD demos when DATABASE_URL is not configured
 *
 * Kept in sync with database/schema_editor.sql seed data
 */
export const FALLBACK_EDITOR_DATA: EditorData[] = [
	{
		id: -1,
		heading: 'Camping, day one',
		compactText: 'Spirits high. Tent mostly up.',
		expandedText:
			'We pitched it facing the view, as the leaflet said. The leaflet did not mention the wind, which also wanted the view. By supper the tent had moved two fields and we had named it.',
		imageSrc: '/img/cardstack/mountain-vista.webp',
		imageAlt: 'Snowy peaks above a sea of cloud',
		bgColor: '#fbf7ee',
		category: 'editor-demo'
	},
	{
		id: -2,
		heading: 'Camping, day two',
		compactText: 'A short walk before breakfast.',
		expandedText:
			'The path was clearly marked at the start and nowhere after that. We had breakfast at a quarter to four. Somebody had carried one boiled egg the whole way and would not say for whom.',
		imageSrc: '/img/cardstack/forest-path.webp',
		imageAlt: 'A path between tall trees with sun coming through',
		bgColor: '#fbf7ee',
		category: 'editor-demo'
	},
	{
		id: -3,
		heading: 'Home',
		compactText: 'Hot water. Nobody mentions the tent.',
		expandedText:
			'We could see the lights from the last hill, and the car went very quiet. The tent is in the garage, still wet, where it will remain until next August, when it will be a surprise.',
		imageSrc: '/img/cardstack/city-lights.webp',
		imageAlt: 'City towers lit at dusk across the water',
		bgColor: '#fbf7ee',
		category: 'editor-demo'
	}
];

/**
 * Fallback employee data for DataGrid demos when database is unavailable
 * Used by DataGrid components when DATABASE_URL is not configured
 *
 * Kept in sync with database/schema_datagrid.sql seed data
 * Sample data demonstrating various employee records for grid features
 */
export const FALLBACK_EMPLOYEES: Employee[] = [
	{
		id: 1,
		firstName: 'Sarah',
		lastName: 'Johnson',
		email: 'sarah.johnson@company.com',
		department: 'Engineering',
		position: 'Senior Developer',
		salary: 95000,
		hireDate: '2020-03-15',
		status: 'active',
		location: 'London',
		phone: '+44 20 7946 0958',
		notes: 'Team lead for backend services'
	},
	{
		id: 2,
		firstName: 'James',
		lastName: 'Smith',
		email: 'james.smith@company.com',
		department: 'Engineering',
		position: 'DevOps Engineer',
		salary: 88000,
		hireDate: '2021-06-01',
		status: 'active',
		location: 'Manchester',
		phone: '+44 161 850 2000',
		notes: 'AWS infrastructure specialist'
	},
	{
		id: 3,
		firstName: 'Emily',
		lastName: 'Brown',
		email: 'emily.brown@company.com',
		department: 'Design',
		position: 'UX Designer',
		salary: 72000,
		hireDate: '2019-09-20',
		status: 'active',
		location: 'London',
		phone: '+44 20 7946 0123',
		notes: 'Leading design system initiative'
	},
	{
		id: 4,
		firstName: 'Michael',
		lastName: 'Davis',
		email: 'michael.davis@company.com',
		department: 'Sales',
		position: 'Account Executive',
		salary: 65000,
		hireDate: '2022-01-10',
		status: 'active',
		location: 'Birmingham',
		phone: '+44 121 234 5678',
		notes: 'Enterprise accounts focus'
	},
	{
		id: 5,
		firstName: 'Jessica',
		lastName: 'Wilson',
		email: 'jessica.wilson@company.com',
		department: 'Marketing',
		position: 'Marketing Manager',
		salary: 78000,
		hireDate: '2020-11-05',
		status: 'active',
		location: 'London',
		phone: '+44 20 7946 0456',
		notes: 'Digital marketing campaigns'
	},
	{
		id: 6,
		firstName: 'David',
		lastName: 'Taylor',
		email: 'david.taylor@company.com',
		department: 'Engineering',
		position: 'Frontend Developer',
		salary: 82000,
		hireDate: '2021-03-22',
		status: 'active',
		location: 'Leeds',
		phone: '+44 113 243 2635',
		notes: 'React and Svelte specialist'
	},
	{
		id: 7,
		firstName: 'Laura',
		lastName: 'Anderson',
		email: 'laura.anderson@company.com',
		department: 'HR',
		position: 'HR Manager',
		salary: 70000,
		hireDate: '2018-07-14',
		status: 'active',
		location: 'London',
		phone: '+44 20 7946 0789',
		notes: 'Recruitment and onboarding'
	},
	{
		id: 8,
		firstName: 'Robert',
		lastName: 'Thomas',
		email: 'robert.thomas@company.com',
		department: 'Finance',
		position: 'Financial Analyst',
		salary: 68000,
		hireDate: '2021-08-30',
		status: 'active',
		location: 'Edinburgh',
		phone: '+44 131 225 2383',
		notes: 'Budget planning and analysis'
	},
	{
		id: 9,
		firstName: 'Sophie',
		lastName: 'Jackson',
		email: 'sophie.jackson@company.com',
		department: 'Engineering',
		position: 'QA Engineer',
		salary: 75000,
		hireDate: '2020-05-18',
		status: 'active',
		location: 'Bristol',
		phone: '+44 117 927 7000',
		notes: 'Automated testing framework'
	},
	{
		id: 10,
		firstName: 'Daniel',
		lastName: 'White',
		email: 'daniel.white@company.com',
		department: 'Design',
		position: 'Product Designer',
		salary: 76000,
		hireDate: '2019-12-03',
		status: 'active',
		location: 'London',
		phone: '+44 20 7946 0321',
		notes: 'Mobile app design'
	}
];

/**
 * Dropdown options for DataGrid inline editing
 * These define the allowed values for select/dropdown fields
 * Keeps data consistent and prevents invalid entries
 */

/**
 * Department options for employee records
 * Based on schema and seed data
 */
export const DEPARTMENT_OPTIONS = [
	'Engineering',
	'Design',
	'Sales',
	'Marketing',
	'HR',
	'Finance',
	'Customer Success'
] as const;

/**
 * Employment status options
 * Used for filtering and inline editing
 */
export const STATUS_OPTIONS = [
	'active',
	'on-leave',
	'terminated'
] as const;

/**
 * Position/role options
 * Comprehensive list of job titles used in the organisation
 */
export const POSITION_OPTIONS = [
	'Junior Developer',
	'Frontend Developer',
	'Senior Developer',
	'DevOps Engineer',
	'QA Engineer',
	'Data Engineer',
	'Security Engineer',
	'Platform Engineer',
	'Mobile Developer',
	'ML Engineer',
	'CTO',
	'UX Designer',
	'UI Designer',
	'Product Designer',
	'Design Director',
	'Account Executive',
	'Sales Representative',
	'Business Development',
	'Sales Director',
	'Marketing Manager',
	'Content Manager',
	'SEO Specialist',
	'Brand Manager',
	'HR Manager',
	'Recruiter',
	'Financial Analyst',
	'Accountant',
	'CFO',
	'Support Manager',
	'Support Engineer'
] as const;

/**
 * Office location options
 * UK cities and remote option
 */
export const LOCATION_OPTIONS = [
	'London',
	'Manchester',
	'Birmingham',
	'Leeds',
	'Edinburgh',
	'Bristol',
	'Glasgow',
	'Brighton',
	'Liverpool',
	'Cardiff',
	'Cambridge',
	'Oxford',
	'Nottingham',
	'Remote'
] as const;

/**
 * Validation fields mapping for dropdown columns
 * Used by both client-side and server-side validation to ensure consistency
 * Maps employee property names to their allowed values
 */
export const VALIDATION_FIELDS: Record<string, readonly string[]> = {
	department: DEPARTMENT_OPTIONS,
	status: STATUS_OPTIONS,
	position: POSITION_OPTIONS,
	location: LOCATION_OPTIONS
};


/**
 * Fallback folder data for FolderFiles component
 * Used when database is unavailable
 *
 * Not the same as the seed data in database/schema_folderfiles.sql, on purpose
 */
export const FALLBACK_FOLDERS: (Folder & { category: string })[] = [
	{
		id: 1,
		label: 'The Custard Creams',
		color: '#a855f7', // purple-500
		description: 'Twelve went in. Four came out. Nobody is talking.',
		category: 'folderfiles-demo'
	},
	{
		id: 2,
		label: 'Dunking Incidents',
		color: '#14b8a6', // teal-500
		description: 'Lost below the surface, and never fully recovered',
		category: 'folderfiles-demo'
	},
	{
		id: 3,
		label: 'The Vicar’s Tin',
		color: '#3b82f6', // blue-500
		description: 'Locked, rattling, and empty by Sunday',
		category: 'folderfiles-demo'
	},
	{
		id: 4,
		label: 'Crumb Evidence',
		color: '#6366f1', // indigo-500
		description: 'Bagged, labelled and slightly stale',
		category: 'folderfiles-demo'
	},
	{
		id: 5,
		label: 'Suspects',
		color: '#374151', // gray-700
		description: 'All of them have been near a kettle',
		category: 'folderfiles-demo'
	},
	{
		id: 6,
		label: 'Cold Cases',
		color: '#f97316', // orange-500
		description: 'Also cold tea',
		category: 'folderfiles-demo'
	}
];


/**
 * Fallback file data for FolderFiles component
 * Used when database is unavailable
 *
 * Not the same as the seed data in database/schema_folderfiles.sql, on purpose
 */
export const FALLBACK_FILES: FileItem[] = [
	{
		id: 1,
		folderId: 1,
		title: 'The Night of the Twelfth',
		subtitle: 'Witness statement',
		previewText:
			'By morning the lid was on sideways. I have never put a lid on sideways.'
	},
	{
		id: 2,
		folderId: 1,
		title: 'Interview with the Dog',
		subtitle: 'Recorded, with pauses',
		previewText:
			'Denied everything, then lay on a wrapper until we changed the subject.'
	},
	{
		id: 3,
		folderId: 1,
		title: 'The Butler’s Moustache',
		subtitle: 'Lab report',
		previewText:
			'Cream on the left side. He says it is shaving foam, and ate some to prove it.'
	},
	{
		id: 4,
		folderId: 2,
		title: 'The Ginger Nut Affair',
		subtitle: 'Incident report',
		previewText:
			'Held under for nine seconds. Came up unmarked. Highly suspicious.'
	},
	{
		id: 5,
		folderId: 2,
		title: 'Half a Rich Tea',
		subtitle: 'Missing person’s report',
		previewText:
			'Last seen leaning. A spoon went in after it and won’t discuss what it saw.'
	},
	{
		id: 6,
		folderId: 3,
		title: 'What the Verger Saw',
		subtitle: 'Sworn, in the vestry',
		previewText:
			'A robed figure with something round. The vicar, or a bishop with a wagon wheel.'
	},
	{
		id: 7,
		folderId: 4,
		title: 'Exhibit A',
		subtitle: 'Found on the stairs',
		previewText:
			'One golden crumb, pointing to a cellar with no biscuits since 1987.'
	},
	{
		id: 8,
		folderId: 5,
		title: 'Grandmother',
		subtitle: 'Above suspicion, allegedly',
		previewText:
			'Cannot manage hard biscuits. Was seen on Tuesday managing seven.'
	},
	{
		id: 9,
		folderId: 6,
		title: 'The Wafer That Wasn’t',
		subtitle: 'Still open',
		previewText:
			'Ordered with an ice cream in August. Never arrived. I think about it more than I should.'
	}
];

// =============================================================================
// MAPPING COMPONENT FALLBACK DATA
// =============================================================================

/**
 * Default map center for UK-focused demos
 * Central London coordinates
 */
export const DEFAULT_MAP_CENTER: LatLng = { lat: 51.5074, lng: -0.1278 };

/**
 * Category options for map markers
 * Used for filtering in MapMarkers component
 */
export const MAP_MARKER_CATEGORIES = [
	'landmark',
	'museum',
	'attraction',
	'restaurant',
	'hotel',
	'park'
] as const;

/**
 * Fallback map marker data for when database is unavailable
 * Used by MapMarkers component when DATABASE_URL is not configured
 *
 * Showcases UK landmarks for demo purposes
 * Kept in sync with database/schema_maps.sql seed data
 */
export const FALLBACK_MAP_MARKERS: MapMarker[] = [
	// London landmarks
	{
		id: 1,
		position: { lat: 51.5014, lng: -0.1419 },
		title: 'Buckingham Palace',
		description:
			"The official London residence of the UK's sovereigns since 1837, featuring the famous Changing of the Guard ceremony.",
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'Westminster, London SW1A 1AA',
			website: 'https://www.royal.uk/royal-residences-buckingham-palace',
			hours: 'Seasonal opening hours'
		}
	},
	{
		id: 2,
		position: { lat: 51.5081, lng: -0.0759 },
		title: 'Tower of London',
		description:
			'Historic castle and former royal residence. Home to the Crown Jewels and famous Beefeater guards.',
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'London EC3N 4AB',
			phone: '+44 20 3166 6000',
			website: 'https://www.hrp.org.uk/tower-of-london/'
		}
	},
	{
		id: 3,
		position: { lat: 51.5194, lng: -0.127 },
		title: 'British Museum',
		description:
			'World-famous museum housing a vast collection of world art and artefacts, including the Rosetta Stone.',
		category: 'museum',
		iconType: 'default',
		metadata: {
			address: 'Great Russell St, London WC1B 3DG',
			hours: 'Daily 10:00-17:00',
			rating: 4.8
		}
	},
	{
		id: 4,
		position: { lat: 51.5033, lng: -0.1195 },
		title: 'London Eye',
		description:
			'Iconic 135m observation wheel on the South Bank offering stunning views across London.',
		category: 'attraction',
		iconType: 'default',
		metadata: {
			address: 'Riverside Building, London SE1 7PB',
			website: 'https://www.londoneye.com/'
		}
	},
	{
		id: 5,
		position: { lat: 51.5007, lng: -0.1246 },
		title: 'Houses of Parliament',
		description:
			'The meeting place of the House of Commons and House of Lords, home to Big Ben.',
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'Westminster, London SW1A 0AA',
			website: 'https://www.parliament.uk/'
		}
	},
	// Other UK cities
	{
		id: 6,
		position: { lat: 53.4808, lng: -2.2426 },
		title: 'Manchester Town Hall',
		description:
			'Victorian neo-Gothic building and iconic Manchester landmark. Grade I listed.',
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'Albert Square, Manchester M2 5DB',
			tags: ['architecture', 'victorian']
		}
	},
	{
		id: 7,
		position: { lat: 55.9533, lng: -3.1883 },
		title: 'Edinburgh Castle',
		description:
			'Historic fortress dominating the skyline of Edinburgh from its position atop Castle Rock.',
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'Castlehill, Edinburgh EH1 2NG',
			website: 'https://www.edinburghcastle.scot/'
		}
	},
	{
		id: 8,
		position: { lat: 51.4545, lng: -2.5879 },
		title: 'Clifton Suspension Bridge',
		description:
			'Iconic suspension bridge spanning the Avon Gorge, designed by Isambard Kingdom Brunel.',
		category: 'landmark',
		iconType: 'default',
		metadata: {
			address: 'Bridge Road, Leigh Woods, Bristol BS8 3PA',
			tags: ['engineering', 'brunel']
		}
	},
	// Restaurants (for category filtering demo)
	{
		id: 9,
		position: { lat: 51.5116, lng: -0.1197 },
		title: 'Dishoom Covent Garden',
		description:
			'Bombay-style cafe serving Indian comfort food in a colonial-era setting.',
		category: 'restaurant',
		iconType: 'pin',
		metadata: {
			address: "12 Upper St Martin's Lane, London WC2H 9FB",
			phone: '+44 20 7420 9320',
			hours: '08:00-23:00'
		}
	},
	{
		id: 10,
		position: { lat: 51.5137, lng: -0.0988 },
		title: 'Borough Market',
		description:
			"London's most renowned food market, offering fresh produce and street food.",
		category: 'restaurant',
		iconType: 'pin',
		metadata: {
			address: '8 Southwark St, London SE1 1TL',
			hours: 'Mon-Sat 10:00-17:00'
		}
	}
];

// =============================================================================
// CALENDAR HEATMAP FALLBACK DATA
// =============================================================================

/**
 * Fallback calendar activity data for past 365 days
 * Simulates realistic contribution patterns:
 * - Lower activity on weekends (0-5 contributions)
 * - Higher activity on weekdays (5-20 contributions)
 * - Occasional zero days for realism
 * - Some random variation to create visual patterns
 */
export const FALLBACK_CALENDAR_DATA: CalendarDataPoint[] = (() => {
	const data: CalendarDataPoint[] = [];
	const today = new Date();

	for (let i = 0; i < 365; i++) {
		const date = new Date(today);
		date.setDate(date.getDate() - i);

		// Get day of week (0 = Sunday, 6 = Saturday)
		const dayOfWeek = date.getDay();
		const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

		// Generate realistic activity value
		let value: number;
		if (Math.random() < 0.1) {
			// 10% chance of zero activity (no contribution)
			value = 0;
		} else if (isWeekend) {
			// Weekend: 0-5 contributions
			value = Math.floor(Math.random() * 6);
		} else {
			// Weekday: 5-20 contributions with some higher spikes
			const baseActivity = 5 + Math.floor(Math.random() * 10);
			const spike = Math.random() < 0.15 ? Math.floor(Math.random() * 6) : 0;
			value = baseActivity + spike;
		}

		// Format date as YYYY-MM-DD
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		const dateString = `${year}-${month}-${day}`;

		data.push({ date: dateString, value });
	}

	// Reverse to have oldest first (more natural for calendar display)
	return data.reverse();
})();

// =============================================================================
// BUBBLE PACKING FALLBACK DATA
// =============================================================================

/**
 * Default colour palette for bubble groups
 * Based on Tableau10 for maximum visual distinction
 */
export const BUBBLE_COLOR_SCHEME = [
	'#4e79a7', // Blue
	'#f28e2c', // Orange
	'#e15759', // Red
	'#76b7b2', // Teal
	'#59a14f', // Green
	'#edc949', // Yellow
	'#af7aa1', // Purple
	'#ff9da7', // Pink
	'#9c755f', // Brown
	'#bab0ab' // Grey
];

// =============================================================================
// SUNBURST CHART FALLBACK DATA
// =============================================================================

/**
 * Default colour scheme for Sunburst chart segments
 * Categorical palette with good visual distinction
 */
export const SUNBURST_COLOR_SCHEME = [
	'#3b82f6', // blue-500
	'#10b981', // emerald-500
	'#f59e0b', // amber-500
	'#ef4444', // red-500
	'#8b5cf6', // violet-500
	'#06b6d4', // cyan-500
	'#f97316', // orange-500
	'#84cc16', // lime-500
	'#ec4899', // pink-500
	'#6366f1' // indigo-500
];

/**
 * Fallback Sunburst data representing a file system structure
 * Demonstrates hierarchical data visualization with multiple levels
 *
 * Structure:
 * - Root (Website)
 *   - src/ (source code)
 *     - components/
 *     - routes/
 *     - lib/
 *   - public/ (static assets)
 *   - config/ (configuration files)
 */
export const FALLBACK_SUNBURST_DATA: SunburstNode = {
	id: 'root',
	name: 'Website',
	children: [
		{
			id: 'src',
			name: 'src',
			color: '#3b82f6',
			children: [
				{
					id: 'components',
					name: 'components',
					children: [
						{ id: 'ui', name: 'UI', value: 120 },
						{ id: 'layout', name: 'Layout', value: 80 },
						{ id: 'forms', name: 'Forms', value: 95 },
						{ id: 'charts', name: 'Charts', value: 65 }
					]
				},
				{
					id: 'routes',
					name: 'routes',
					children: [
						{ id: 'home', name: 'Home', value: 45 },
						{ id: 'about', name: 'About', value: 30 },
						{ id: 'blog', name: 'Blog', value: 85 },
						{ id: 'api', name: 'API', value: 110 }
					]
				},
				{
					id: 'lib',
					name: 'lib',
					children: [
						{ id: 'utils', name: 'Utils', value: 55 },
						{ id: 'types', name: 'Types', value: 40 },
						{ id: 'server', name: 'Server', value: 75 }
					]
				}
			]
		},
		{
			id: 'public',
			name: 'public',
			color: '#10b981',
			children: [
				{ id: 'images', name: 'Images', value: 200 },
				{ id: 'fonts', name: 'Fonts', value: 45 },
				{ id: 'icons', name: 'Icons', value: 35 }
			]
		},
		{
			id: 'config',
			name: 'config',
			color: '#f59e0b',
			children: [
				{ id: 'svelte', name: 'Svelte Config', value: 15 },
				{ id: 'vite', name: 'Vite Config', value: 20 },
				{ id: 'tailwind', name: 'Tailwind', value: 25 },
				{ id: 'typescript', name: 'TypeScript', value: 18 }
			]
		}
	]
};

/**
 * Alternative Sunburst data: Sales breakdown by region and product
 * Useful for business analytics visualizations
 */
export const FALLBACK_SUNBURST_SALES: SunburstNode = {
	id: 'sales',
	name: 'Sales 2024',
	children: [
		{
			id: 'europe',
			name: 'Europe',
			color: '#3b82f6',
			children: [
				{
					id: 'uk',
					name: 'UK',
					children: [
						{ id: 'uk-electronics', name: 'Electronics', value: 450 },
						{ id: 'uk-clothing', name: 'Clothing', value: 320 },
						{ id: 'uk-home', name: 'Home', value: 180 }
					]
				},
				{
					id: 'germany',
					name: 'Germany',
					children: [
						{ id: 'de-electronics', name: 'Electronics', value: 380 },
						{ id: 'de-automotive', name: 'Automotive', value: 520 },
						{ id: 'de-home', name: 'Home', value: 210 }
					]
				},
				{
					id: 'france',
					name: 'France',
					children: [
						{ id: 'fr-fashion', name: 'Fashion', value: 290 },
						{ id: 'fr-food', name: 'Food', value: 340 },
						{ id: 'fr-electronics', name: 'Electronics', value: 260 }
					]
				}
			]
		},
		{
			id: 'americas',
			name: 'Americas',
			color: '#10b981',
			children: [
				{
					id: 'usa',
					name: 'USA',
					children: [
						{ id: 'us-tech', name: 'Tech', value: 780 },
						{ id: 'us-retail', name: 'Retail', value: 560 },
						{ id: 'us-services', name: 'Services', value: 420 }
					]
				},
				{
					id: 'canada',
					name: 'Canada',
					children: [
						{ id: 'ca-resources', name: 'Resources', value: 340 },
						{ id: 'ca-tech', name: 'Tech', value: 280 }
					]
				}
			]
		},
		{
			id: 'asia',
			name: 'Asia Pacific',
			color: '#f59e0b',
			children: [
				{
					id: 'japan',
					name: 'Japan',
					children: [
						{ id: 'jp-electronics', name: 'Electronics', value: 620 },
						{ id: 'jp-automotive', name: 'Automotive', value: 480 }
					]
				},
				{
					id: 'australia',
					name: 'Australia',
					children: [
						{ id: 'au-mining', name: 'Mining', value: 390 },
						{ id: 'au-services', name: 'Services', value: 270 }
					]
				}
			]
		}
	]
};

// =============================================================================
// RADIAL CLUSTER FALLBACK DATA
// =============================================================================

/**
 * Fallback hierarchical data for RadialCluster component
 * Represents a software package hierarchy similar to the D3 flare dataset
 * Used when database is unavailable
 *
 * Structure demonstrates:
 * - Multiple levels of nesting (3-4 levels deep)
 * - Varying number of children per node
 * - Mix of branch and leaf nodes
 */
export const FALLBACK_RADIAL_CLUSTER_DATA: RadialClusterNode = {
	name: 'flare',
	children: [
		{
			name: 'analytics',
			children: [
				{
					name: 'cluster',
					children: [
						{ name: 'AgglomerativeCluster', value: 3938 },
						{ name: 'CommunityStructure', value: 3812 },
						{ name: 'HierarchicalCluster', value: 6714 },
						{ name: 'MergeEdge', value: 743 }
					]
				},
				{
					name: 'graph',
					children: [
						{ name: 'BetweennessCentrality', value: 3534 },
						{ name: 'LinkDistance', value: 5731 },
						{ name: 'MaxFlowMinCut', value: 7840 },
						{ name: 'ShortestPaths', value: 5914 },
						{ name: 'SpanningTree', value: 3416 }
					]
				},
				{
					name: 'optimization',
					children: [
						{ name: 'AspectRatioBanker', value: 7074 }
					]
				}
			]
		},
		{
			name: 'animate',
			children: [
				{ name: 'Easing', value: 17010 },
				{ name: 'FunctionSequence', value: 5842 },
				{
					name: 'interpolate',
					children: [
						{ name: 'ArrayInterpolator', value: 1983 },
						{ name: 'ColorInterpolator', value: 2047 },
						{ name: 'DateInterpolator', value: 1375 },
						{ name: 'Interpolator', value: 8746 },
						{ name: 'MatrixInterpolator', value: 2202 },
						{ name: 'NumberInterpolator', value: 1382 },
						{ name: 'ObjectInterpolator', value: 1629 },
						{ name: 'PointInterpolator', value: 1675 },
						{ name: 'RectangleInterpolator', value: 2042 }
					]
				},
				{ name: 'ISchedulable', value: 1041 },
				{ name: 'Parallel', value: 5176 },
				{ name: 'Pause', value: 449 },
				{ name: 'Scheduler', value: 5593 },
				{ name: 'Sequence', value: 5534 },
				{ name: 'Transition', value: 9201 },
				{ name: 'Transitioner', value: 19975 },
				{ name: 'TransitionEvent', value: 1116 },
				{ name: 'Tween', value: 6006 }
			]
		},
		{
			name: 'data',
			children: [
				{ name: 'converters', children: [
					{ name: 'Converters', value: 721 },
					{ name: 'DelimitedTextConverter', value: 4294 },
					{ name: 'GraphMLConverter', value: 9800 },
					{ name: 'IDataConverter', value: 1314 },
					{ name: 'JSONConverter', value: 2220 }
				]},
				{ name: 'DataField', value: 1759 },
				{ name: 'DataSchema', value: 2165 },
				{ name: 'DataSet', value: 586 },
				{ name: 'DataSource', value: 3331 },
				{ name: 'DataTable', value: 772 },
				{ name: 'DataUtil', value: 3322 }
			]
		},
		{
			name: 'display',
			children: [
				{ name: 'DirtySprite', value: 8833 },
				{ name: 'LineSprite', value: 1732 },
				{ name: 'RectSprite', value: 3623 },
				{ name: 'TextSprite', value: 10066 }
			]
		},
		{
			name: 'flex',
			children: [
				{ name: 'FlareVis', value: 4116 }
			]
		},
		{
			name: 'physics',
			children: [
				{ name: 'DragForce', value: 1082 },
				{ name: 'GravityForce', value: 1336 },
				{ name: 'IForce', value: 319 },
				{ name: 'NBodyForce', value: 10498 },
				{ name: 'Particle', value: 2822 },
				{ name: 'Simulation', value: 9983 },
				{ name: 'Spring', value: 2213 },
				{ name: 'SpringForce', value: 1681 }
			]
		},
		{
			name: 'query',
			children: [
				{ name: 'AggregateExpression', value: 1616 },
				{ name: 'And', value: 1027 },
				{ name: 'Arithmetic', value: 3891 },
				{ name: 'Average', value: 891 },
				{ name: 'BinaryExpression', value: 2893 },
				{ name: 'Comparison', value: 5103 },
				{ name: 'CompositeExpression', value: 3677 },
				{ name: 'Count', value: 781 },
				{ name: 'DateUtil', value: 4141 },
				{ name: 'Distinct', value: 933 },
				{ name: 'Expression', value: 5130 },
				{ name: 'ExpressionIterator', value: 3617 },
				{ name: 'Fn', value: 3240 },
				{ name: 'If', value: 2732 },
				{ name: 'IsA', value: 2039 },
				{ name: 'Literal', value: 1214 },
				{ name: 'Match', value: 3748 },
				{ name: 'Maximum', value: 843 },
				{ name: 'methods', children: [
					{ name: 'add', value: 593 },
					{ name: 'and', value: 330 },
					{ name: 'average', value: 287 },
					{ name: 'count', value: 277 },
					{ name: 'distinct', value: 292 },
					{ name: 'div', value: 595 },
					{ name: 'eq', value: 594 },
					{ name: 'fn', value: 460 },
					{ name: 'gt', value: 603 },
					{ name: 'gte', value: 625 },
					{ name: 'iff', value: 748 },
					{ name: 'isa', value: 461 },
					{ name: 'lt', value: 597 },
					{ name: 'lte', value: 619 },
					{ name: 'max', value: 283 },
					{ name: 'min', value: 283 },
					{ name: 'mod', value: 591 },
					{ name: 'mul', value: 603 },
					{ name: 'neq', value: 599 },
					{ name: 'not', value: 386 },
					{ name: 'or', value: 323 },
					{ name: 'orderby', value: 307 },
					{ name: 'range', value: 772 },
					{ name: 'select', value: 296 },
					{ name: 'stddev', value: 363 },
					{ name: 'sub', value: 600 },
					{ name: 'sum', value: 280 },
					{ name: 'update', value: 307 },
					{ name: 'variance', value: 335 },
					{ name: 'where', value: 299 },
					{ name: 'xor', value: 354 }
				]},
				{ name: 'Minimum', value: 843 },
				{ name: 'Not', value: 1554 },
				{ name: 'Or', value: 970 },
				{ name: 'Query', value: 13896 },
				{ name: 'Range', value: 1594 },
				{ name: 'StringUtil', value: 4130 },
				{ name: 'Sum', value: 791 },
				{ name: 'Variable', value: 1124 },
				{ name: 'Variance', value: 1876 },
				{ name: 'Xor', value: 1101 }
			]
		},
		{
			name: 'scale',
			children: [
				{ name: 'IScaleMap', value: 2105 },
				{ name: 'LinearScale', value: 1316 },
				{ name: 'LogScale', value: 3151 },
				{ name: 'OrdinalScale', value: 3770 },
				{ name: 'QuantileScale', value: 2435 },
				{ name: 'QuantitativeScale', value: 4839 },
				{ name: 'RootScale', value: 1756 },
				{ name: 'Scale', value: 4268 },
				{ name: 'ScaleType', value: 1821 },
				{ name: 'TimeScale', value: 5833 }
			]
		},
		{
			name: 'util',
			children: [
				{ name: 'Arrays', value: 8258 },
				{ name: 'Colors', value: 10001 },
				{ name: 'Dates', value: 8217 },
				{ name: 'Displays', value: 12555 },
				{ name: 'Filter', value: 2324 },
				{ name: 'Geometry', value: 10993 },
				{
					name: 'heap',
					children: [
						{ name: 'FibonacciHeap', value: 9354 },
						{ name: 'HeapNode', value: 1233 }
					]
				},
				{ name: 'IEvaluable', value: 335 },
				{ name: 'IPredicate', value: 383 },
				{ name: 'IValueProxy', value: 874 },
				{
					name: 'math',
					children: [
						{ name: 'DenseMatrix', value: 3165 },
						{ name: 'IMatrix', value: 2815 },
						{ name: 'SparseMatrix', value: 3366 }
					]
				},
				{ name: 'Maths', value: 17705 },
				{ name: 'Orientation', value: 1486 },
				{
					name: 'palette',
					children: [
						{ name: 'ColorPalette', value: 6367 },
						{ name: 'Palette', value: 1229 },
						{ name: 'ShapePalette', value: 2059 },
						{ name: 'SizePalette', value: 2291 }
					]
				},
				{ name: 'Property', value: 5559 },
				{ name: 'Shapes', value: 19118 },
				{ name: 'Sort', value: 6887 },
				{ name: 'Stats', value: 6557 },
				{ name: 'Strings', value: 22026 }
			]
		},
		{
			name: 'vis',
			children: [
				{
					name: 'axis',
					children: [
						{ name: 'Axes', value: 1302 },
						{ name: 'Axis', value: 24593 },
						{ name: 'AxisGridLine', value: 652 },
						{ name: 'AxisLabel', value: 636 },
						{ name: 'CartesianAxes', value: 6703 }
					]
				},
				{
					name: 'controls',
					children: [
						{ name: 'AnchorControl', value: 2138 },
						{ name: 'ClickControl', value: 3824 },
						{ name: 'Control', value: 1353 },
						{ name: 'ControlList', value: 4665 },
						{ name: 'DragControl', value: 2649 },
						{ name: 'ExpandControl', value: 2832 },
						{ name: 'HoverControl', value: 4896 },
						{ name: 'IControl', value: 763 },
						{ name: 'PanZoomControl', value: 5222 },
						{ name: 'SelectionControl', value: 7862 },
						{ name: 'TooltipControl', value: 8435 }
					]
				},
				{
					name: 'data',
					children: [
						{ name: 'Data', value: 20544 },
						{ name: 'DataList', value: 19788 },
						{ name: 'DataSprite', value: 10349 },
						{ name: 'EdgeSprite', value: 3301 },
						{ name: 'NodeSprite', value: 19382 },
						{
							name: 'render',
							children: [
								{ name: 'ArrowType', value: 698 },
								{ name: 'EdgeRenderer', value: 5569 },
								{ name: 'IRenderer', value: 353 },
								{ name: 'ShapeRenderer', value: 2247 }
							]
						},
						{ name: 'ScaleBinding', value: 11275 },
						{ name: 'Tree', value: 7147 },
						{ name: 'TreeBuilder', value: 9930 }
					]
				},
				{
					name: 'events',
					children: [
						{ name: 'DataEvent', value: 2313 },
						{ name: 'SelectionEvent', value: 1880 },
						{ name: 'TooltipEvent', value: 1701 },
						{ name: 'VisualizationEvent', value: 1117 }
					]
				},
				{
					name: 'legend',
					children: [
						{ name: 'Legend', value: 20859 },
						{ name: 'LegendItem', value: 4614 },
						{ name: 'LegendRange', value: 10530 }
					]
				},
				{
					name: 'operator',
					children: [
						{
							name: 'distortion',
							children: [
								{ name: 'BifocalDistortion', value: 4461 },
								{ name: 'Distortion', value: 6314 },
								{ name: 'FisheyeDistortion', value: 3444 }
							]
						},
						{
							name: 'encoder',
							children: [
								{ name: 'ColorEncoder', value: 3179 },
								{ name: 'Encoder', value: 4060 },
								{ name: 'PropertyEncoder', value: 4138 },
								{ name: 'ShapeEncoder', value: 1690 },
								{ name: 'SizeEncoder', value: 1830 }
							]
						},
						{
							name: 'filter',
							children: [
								{ name: 'FisheyeTreeFilter', value: 5219 },
								{ name: 'GraphDistanceFilter', value: 3165 },
								{ name: 'VisibilityFilter', value: 3509 }
							]
						},
						{ name: 'IOperator', value: 1286 },
						{
							name: 'label',
							children: [
								{ name: 'Labeler', value: 9956 },
								{ name: 'RadialLabeler', value: 3899 },
								{ name: 'StackedAreaLabeler', value: 3202 }
							]
						},
						{
							name: 'layout',
							children: [
								{ name: 'AxisLayout', value: 6725 },
								{ name: 'BundledEdgeRouter', value: 3727 },
								{ name: 'CircleLayout', value: 9317 },
								{ name: 'CirclePackingLayout', value: 12003 },
								{ name: 'DendrogramLayout', value: 4853 },
								{ name: 'ForceDirectedLayout', value: 8411 },
								{ name: 'IcicleTreeLayout', value: 4864 },
								{ name: 'IndentedTreeLayout', value: 3174 },
								{ name: 'Layout', value: 7881 },
								{ name: 'NodeLinkTreeLayout', value: 12870 },
								{ name: 'PieLayout', value: 2728 },
								{ name: 'RadialTreeLayout', value: 12348 },
								{ name: 'RandomLayout', value: 870 },
								{ name: 'StackedAreaLayout', value: 9121 },
								{ name: 'TreeMapLayout', value: 9191 }
							]
						},
						{ name: 'Operator', value: 2490 },
						{ name: 'OperatorList', value: 5248 },
						{ name: 'OperatorSequence', value: 4190 },
						{ name: 'OperatorSwitch', value: 2581 },
						{ name: 'SortOperator', value: 2023 }
					]
				},
				{ name: 'Visualization', value: 16540 }
			]
		}
	]
};

// =============================================================================
// GEOGRAPHY
// =============================================================================

/**
 * World countries GeoJSON for globe demos
 * Low-resolution version for performance
 */
export const WORLD_GEOJSON_URL =
	'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

// =============================================================================
// BENTO GRID FALLBACK DATA
// =============================================================================

/**
 * Fallback data for Bento Grid component
 * Showcases a variety of tile sizes and content types
 */
export const FALLBACK_BENTO_ITEMS: BentoItem[] = [
	{
		id: 1,
		title: 'Analytics Dashboard',
		description: 'Monitor your key performance indicators in real-time with our advanced analytics suite.',
		icon: '📊',
		colSpan: 2,
		rowSpan: 2,
		class: 'bg-blue-50 dark:bg-blue-900/20'
	},
	{
		id: 2,
		title: 'Cloud Storage',
		description: 'Secure and scalable cloud storage for all your digital assets.',
		icon: '☁️',
		colSpan: 1,
		rowSpan: 1,
		class: 'bg-indigo-50 dark:bg-indigo-900/20'
	},
	{
		id: 3,
		title: 'Global Connectivity',
		description: 'Connect with users across the globe with our high-speed network.',
		icon: '🌍',
		colSpan: 1,
		rowSpan: 2,
		class: 'bg-purple-50 dark:bg-purple-900/20'
	},
	{
		id: 4,
		title: 'Smart Security',
		description: 'Enterprise-grade security to keep your data safe and sound.',
		icon: '🔒',
		colSpan: 1,
		rowSpan: 1,
		class: 'bg-slate-50 dark:bg-slate-900/20'
	},
	{
		id: 5,
		title: 'Team Collaboration',
		description: 'Empower your team with tools built for seamless collaboration.',
		icon: '👥',
		colSpan: 2,
		rowSpan: 1,
		class: 'bg-emerald-50 dark:bg-emerald-900/20'
	}
];

// =============================================================================
// FLOATING DOCK FALLBACK DATA
// =============================================================================

/**
 * Fallback items for Floating Dock
 * Showcases a mix of utility and navigation icons
 */
export const FALLBACK_DOCK_ITEMS: FloatingDockItem[] = [
	{ id: 1, title: 'Home', icon: '🏠', href: '/' },
	{ id: 2, title: 'Dashboard', icon: '📊', href: '/dashboard' },
	{ id: 3, title: 'Profile', icon: '👤', href: '/profile' },
	{ id: 4, title: 'Settings', icon: '⚙️', href: '/settings' },
	{ id: 5, title: 'Search', icon: '🔍', href: '/commandk' },
	{ id: 6, title: 'Help', icon: '❓', href: '/help' }
];

/**
 * Fallback Gantt schedule. Dates are computed relative to "today" so the today
 * marker always lands inside the rendered chart regardless of when the demo loads.
 */
function ganttOffsetDate(days: number): string {
	const date = new Date();
	date.setHours(0, 0, 0, 0);
	date.setDate(date.getDate() + days);
	// Swedish dates use YYYY-MM-DD and keep the local day, even in summer time.
	return date.toLocaleDateString('sv-SE');
}

export const FALLBACK_GANTT: GanttTask[] = [
	{
		id: 'discovery',
		name: 'Discovery & research',
		start: ganttOffsetDate(-7),
		end: ganttOffsetDate(-1),
		progress: 100,
		group: 'Plan',
		assignee: 'Kit'
	},
	{
		id: 'kickoff',
		name: 'Kick-off milestone',
		start: ganttOffsetDate(0),
		end: ganttOffsetDate(0),
		isMilestone: true,
		dependencies: ['discovery'],
		color: '#f59e0b',
		group: 'Plan'
	},
	{
		id: 'design',
		name: 'Design system',
		start: ganttOffsetDate(1),
		end: ganttOffsetDate(8),
		progress: 60,
		dependencies: ['kickoff'],
		group: 'Build',
		assignee: 'Gran'
	},
	{
		id: 'build-frontend',
		name: 'Build front-end',
		start: ganttOffsetDate(5),
		end: ganttOffsetDate(16),
		progress: 25,
		dependencies: ['design'],
		group: 'Build',
		assignee: 'Alex'
	},
	{
		id: 'build-api',
		name: 'Build API',
		start: ganttOffsetDate(2),
		end: ganttOffsetDate(12),
		progress: 40,
		dependencies: ['kickoff'],
		group: 'Build',
		assignee: 'Dad'
	},
	{
		id: 'integrate',
		name: 'Integrate & QA',
		start: ganttOffsetDate(13),
		end: ganttOffsetDate(20),
		progress: 0,
		dependencies: ['build-frontend', 'build-api'],
		group: 'Ship'
	},
	{
		id: 'launch',
		name: 'Launch',
		start: ganttOffsetDate(22),
		end: ganttOffsetDate(22),
		isMilestone: true,
		dependencies: ['integrate'],
		color: '#10b981',
		group: 'Ship'
	}
];
