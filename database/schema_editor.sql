-- Editor Data Table Schema
-- This table stores data for the CRUD Editor demo component
-- It demonstrates database integration with graceful fallback patterns

DROP TABLE IF EXISTS editor_data CASCADE;

CREATE TABLE editor_data (
    id SERIAL PRIMARY KEY,
    heading VARCHAR(255) NOT NULL,
    compact_text TEXT NOT NULL,
    expanded_text TEXT NOT NULL,
    image_url TEXT NOT NULL,
    image_alt VARCHAR(255) NOT NULL,
    bg_color VARCHAR(50) DEFAULT 'bg-lime-100',
    category VARCHAR(50) DEFAULT 'editor-demo',
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indices for performance
CREATE INDEX idx_editor_data_display_order ON editor_data(display_order);
CREATE INDEX idx_editor_data_category ON editor_data(category);
CREATE INDEX idx_editor_data_is_active ON editor_data(is_active);

-- Auto-update trigger for updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_editor_data_updated_at
    BEFORE UPDATE ON editor_data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed data for demo
INSERT INTO editor_data (heading, compact_text, expanded_text, image_url, image_alt, bg_color, category, display_order)
VALUES
    (
        'Camping, day one',
        'Spirits high. Tent mostly up.',
        'We pitched it facing the view, as the leaflet said. The leaflet did not mention the wind, which also wanted the view. By supper the tent had moved two fields and we had named it.',
        '/img/cardstack/mountain-vista.webp',
        'Snowy peaks above a sea of cloud',
        '#fbf7ee',
        'editor-demo',
        1
    ),
    (
        'Camping, day two',
        'A short walk before breakfast.',
        'The path was clearly marked at the start and nowhere after that. We had breakfast at a quarter to four. Somebody had carried one boiled egg the whole way and would not say for whom.',
        '/img/cardstack/forest-path.webp',
        'A path between tall trees with sun coming through',
        '#fbf7ee',
        'editor-demo',
        2
    ),
    (
        'Home',
        'Hot water. Nobody mentions the tent.',
        'We could see the lights from the last hill, and the car went very quiet. The tent is in the garage, still wet, where it will remain until next August, when it will be a surprise.',
        '/img/cardstack/city-lights.webp',
        'City towers lit at dusk across the water',
        '#fbf7ee',
        'editor-demo',
        3
    );
