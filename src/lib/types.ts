/**
 * Shared TypeScript type definitions for the CardStack template project
 *
 * This file contains all shared types used across components and server-side code
 * to ensure type consistency and prevent duplication.
 */

import type { Folder, FileItem } from '$lib/components/FolderFiles.svelte';

/**
 * Database row structure from the cards table
 * Maps to the schema defined in database/schema.sql
 *
 * @property id - Unique identifier (auto-increment)
 * @property title - Card title
 * @property description - Card description/content (can contain HTML)
 * @property image_url - URL to card image
 * @property display_order - Order for displaying cards (lower numbers first)
 * @property created_at - Timestamp when card was created
 */
export interface Card {
	image?: string;
	title?: string;
	content?: string;
}
export interface CardRow {
	id: number;
	title: string;
	description: string;
	image_url: string;
	display_order: number;
	created_at: Date;
}

// Kept here as a type re-export for existing imports; the component owns its API.
export type { CardStackProps } from './components/CardStack.svelte';

export type { MarqueeProps } from './components/Marquee.svelte';


// ==================================================
// DATABASE TYPES FOR ADDITIONAL COMPONENTS
// ==================================================

/**
 * Testimonial data structure for Marquee demos
 *
 * @property id - Optional database ID
 * @property name - Person's name
 * @property role - Job title/role
 * @property company - Company name
 * @property quote - Testimonial text
 * @property avatar - Emoji or icon character (default: '👤')
 * @property category - For filtering (e.g., 'static', 'interactive')
 */
export interface Testimonial {
	id?: number;
	name: string;
	role: string;
	company: string;
	quote: string;
	avatar?: string;
	category?: string;
}

/**
 * Database row structure from the testimonials table
 * Maps to the schema defined in database/schema_v2.sql
 */
export interface TestimonialRow {
	id: number;
	name: string;
	role: string;
	company: string;
	quote: string;
	avatar: string;
	category: string;
	display_order: number;
	is_active: boolean;
	created_at: Date;
}

/**
 * Expanding card data structure
 * Extends ExpandingCardProps with database metadata
 */
export interface ExpandingCardData {
	id?: number;
	heading: string;
	compactText: string;
	expandedText: string;
	imageSrc: string;
	imageAlt: string;
	bgColor?: string;
	category?: string;
}

/**
 * Database row structure from the expanding_cards table
 * Maps to the schema defined in database/schema_v2.sql
 */
export interface ExpandingCardRow {
	id: number;
	heading: string;
	compact_text: string;
	expanded_text: string;
	image_url: string;
	image_alt: string;
	bg_color: string;
	category: string;
	display_order: number;
	is_active: boolean;
	created_at: Date;
}

/**
 * Link preview data for LinkImageHover component
 * Extends LinkImageHoverProps with database metadata
 */
export interface LinkPreview {
	id?: number;
	text: string;
	href: string;
	imageSrc: string;
	imageAlt: string;
	imageWidth?: string;
	target?: string;
	category?: string;
	description?: string;
}

/**
 * Database row structure from the link_previews table
 * Maps to the schema defined in database/schema_v2.sql
 */
export interface LinkPreviewRow {
	id: number;
	text: string;
	href: string;
	image_url: string;
	image_alt: string;
	image_width: string;
	target: string;
	category: string;
	description: string | null;
	display_order: number;
	is_active: boolean;
	created_at: Date;
}

// ==================================================
// EDITOR COMPONENT TYPES (CRUD Demo)
// ==================================================

/**
 * Database row structure from the editor_data table
 * Maps to the schema defined in database/schema_editor.sql
 */
export interface EditorDataRow {
	id: number;
	heading: string;
	compact_text: string;
	expanded_text: string;
	image_url: string;
	image_alt: string;
	bg_color: string;
	category: string;
	display_order: number;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}

// ==================================================
// FORM FIELD TYPES (Modular Form Components)
// ==================================================

/**
 * Supported field types for form components
 */
export type FieldType =
	| 'text'
	| 'textarea'
	| 'number'
	| 'email'
	| 'url'
	| 'tel'
	| 'password'
	| 'search'
	| 'date'
	| 'time'
	| 'datetime-local'
	| 'color'
	| 'range'
	| 'file'
	| 'checkbox'
	| 'checkbox-group'
	| 'radio'
	| 'select'
	| 'switch';

// ==================================================
// DATAGRID COMPONENT TYPES
// ==================================================

/**
 * Employee data structure for DataGrid demonstrations
 * Sample data for showcasing grid features like sorting, filtering, editing
 *
 * @property id - Unique employee identifier
 * @property firstName - Employee's first name
 * @property lastName - Employee's last name
 * @property email - Employee's email address
 * @property department - Department name (e.g., 'Engineering', 'Sales')
 * @property position - Job title/position
 * @property salary - Annual salary in GBP
 * @property hireDate - The day they were hired, such as '2026-06-20'
 * @property status - Employment status (e.g., 'active', 'on-leave')
 * @property location - Office location/city
 * @property phone - Contact phone number
 * @property notes - Additional notes or comments
 */
export interface Employee {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	department: string;
	position: string;
	salary: number;
	hireDate: string; // A day, such as '2026-06-20'. A Date is a moment, and can change day with the time zone.
	status: string;
	location?: string;
	phone?: string;
	notes?: string;
}

/**
 * Database row structure from the employees table
 * Maps to the schema defined in database/schema_datagrid.sql
 */
export interface EmployeeRow {
	id: number;
	first_name: string;
	last_name: string;
	email: string;
	department: string;
	position: string;
	salary: number;
	hire_date: Date;
	status: string;
	location: string | null;
	phone: string | null;
	notes: string | null;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}

// ==================================================
// SPEEDDIAL COMPONENT TYPES — the portable component owns its API.
// ==================================================

export type {
	SpeedDialAction,
	SpeedDialDirection,
	SpeedDialProps,
	SpeedDialType
} from './components/SpeedDial.svelte';

// ==================================================
// AUTHENTICATION TYPES
// ==================================================

// ==================================================
// FOLDERFILES COMPONENT TYPES (Hierarchical Document Viewer)
// ==================================================

/**
 * Database row structure from the folders table
 * Maps to the schema defined in database/schema_folderfiles.sql
 */
export interface FolderRow {
	id: number;
	label: string;
	color: string;
	text_color: string;
	icon: string | null;
	description: string | null;
	category: string;
	display_order: number;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}

/**
 * Database row structure from the files table
 * Maps to the schema defined in database/schema_folderfiles.sql
 */
export interface FileItemRow {
	id: number;
	folder_id: number;
	title: string;
	subtitle: string | null;
	preview_text: string;
	content: string | null;
	pages: string | null;
	thumbnail_url: string | null;
	metadata: string | null;
	file_type: string;
	display_order: number;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}

/**
 * Complete folder with its files
 * Used for hierarchical data structure
 *
 * @property folder - Folder information
 * @property files - Array of files within this folder
 */
export interface FolderWithFiles {
	folder: Folder;
	files: FileItem[];
}

// ==================================================
// MAPPING COMPONENT TYPES
// ==================================================

/**
 * Geographic coordinates for map positioning
 *
 * @property lat - Latitude in decimal degrees (-90 to 90)
 * @property lng - Longitude in decimal degrees (-180 to 180)
 */
export interface LatLng {
	lat: number;
	lng: number;
}

/**
 * Map marker data structure
 * Represents a single point on the map with associated information
 *
 * @property id - Unique identifier for the marker
 * @property position - Geographic coordinates (lat/lng)
 * @property title - Display title for the marker (shown in popup header)
 * @property description - Optional detailed description (shown in popup body)
 * @property category - Optional category for filtering/styling (e.g., 'restaurant', 'hotel')
 * @property iconType - Optional icon type for custom marker styling
 * @property imageUrl - Optional image URL for popup display
 * @property metadata - Optional additional data (phone, website, hours, etc.)
 */
export interface MapMarkerMetadata {
	address?: string;
	phone?: string;
	website?: string;
	hours?: string;
	rating?: number;
	tags?: string[];
}
export interface MapMarker {
	id: number;
	position: LatLng;
	title: string;
	description?: string;
	category?: string;
	iconType?: 'default' | 'pin' | 'circle' | 'custom';
	imageUrl?: string;
	metadata?: MapMarkerMetadata;
}

/**
 * Database row structure from the map_markers table
 * Maps to the schema defined in database/schema_maps.sql
 */
export interface MapMarkerRow {
	id: number;
	latitude: number;
	longitude: number;
	title: string;
	description: string | null;
	category: string;
	icon_type: string;
	image_url: string | null;
	metadata: string | null; // JSON string
	display_order: number;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}

/**
 * Configuration for map view state
 * Used to set initial view and track current view
 */
export interface MapViewState {
	center: LatLng;
	zoom: number;
}

/**
}

// ==================================================
// LOCATION SERVICES COMPONENT TYPES
// ==================================================

// =============================================================================
// SCRATCH TO REVEAL COMPONENT TYPES
// =============================================================================

// =============================================================================
// BEFORE/AFTER COMPONENT TYPES
// =============================================================================

// =============================================================================
// BUBBLE PACKING TYPES
// =============================================================================

// =============================================================================
// RADIAL CLUSTER TYPES (Hierarchical Tree Visualization)
// =============================================================================

// =============================================================================
// DOME GALLERY TYPES
// =============================================================================

// =============================================================================
// CALENDAR HEATMAP TYPES
// =============================================================================

// =============================================================================
// SUNBURST CHART TYPES
// =============================================================================

// =============================================================================
// BENTO GRID COMPONENT TYPES
// =============================================================================

// =============================================================================
// COMMAND PALETTE COMPONENT TYPES
// =============================================================================

// =============================================================================
// FLOATING DOCK COMPONENT TYPES
// =============================================================================

// =============================================================================
// TYPEWRITER COMPONENT TYPES
// =============================================================================

// =============================================================================
// PATH TEXT COMPONENT TYPES (AnimatedText, WaveText)
// =============================================================================

/**
 * A single task or milestone on a Gantt chart.
 *
 * @property id - Stable identifier referenced by dependencies and keyed each loops.
 * @property name - Label shown in the left column.
 * @property start - Start date (ISO 8601 string or Date).
 * @property end - End date (ISO 8601 string or Date). For milestones, end may equal start.
 * @property progress - 0–100 completion percentage. Drives the inner shaded bar.
 * @property dependencies - Ids of tasks this one depends on; arrows render finish→start.
 * @property isMilestone - When true, renders a diamond at start instead of a bar.
 * @property color - CSS colour for the bar/marker. Falls back to a per-group palette.
 * @property group - Optional swimlane name; tasks in the same group share a row colour band.
 * @property assignee - Optional person/team label shown alongside the task name.
 */
export interface GanttTask {
	id: string;
	name: string;
	start: string | Date;
	end: string | Date;
	progress?: number;
	dependencies?: string[];
	isMilestone?: boolean;
	color?: string;
	group?: string;
	assignee?: string;
}

/**
 * Database row for the gantt_tasks table (see database/schema_gantt.sql).
 * Server utilities transform snake_case → camelCase at the boundary.
 */
export interface GanttTaskRow {
	id: number;
	task_key: string;
	name: string;
	start_date: string;
	end_date: string;
	progress: number | null;
	is_milestone: boolean;
	color: string | null;
	group_name: string | null;
	assignee: string | null;
	display_order: number;
	is_active: boolean;
	created_at: Date;
	updated_at: Date;
}













// =============================================================================
// COMPONENT DOCS (server-rendered sibling .md)
// =============================================================================

/**
 * A component's sibling .md doc, rendered to sanitised HTML on the server by
 * `src/routes/+layout.server.ts` and read by ComponentPageShell via page data.
 * `path` is the repo-relative doc path so the shell can confirm the HTML
 * belongs to the component it is rendering.
 */
export interface ComponentDocsData {
	path: string;
	html: string;
}

/** The person who is signed in, as our own pages see them. */
export interface AuthUser {
	id: string;
	name?: string | null;
	email?: string | null;
	image?: string | null;
}
