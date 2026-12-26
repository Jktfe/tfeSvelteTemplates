-- Card Stack Template Database Schema
-- This table stores card data for the CardStack component examples
-- Run this in your Neon database console to set up the schema

-- Drop table if exists (for clean reinstallation)
DROP TABLE IF EXISTS cards CASCADE;

-- Create cards table
CREATE TABLE cards (
    id SERIAL PRIMARY KEY,                      -- Unique identifier for each card
    title VARCHAR(255) NOT NULL,                -- Card title (displayed at top)
    description TEXT,                           -- Card content/description (displayed at bottom)
    image_url TEXT NOT NULL,                    -- URL to card background image
    display_order INTEGER NOT NULL DEFAULT 0,   -- Order for displaying cards (lower = first)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- Timestamp when card was created
);

-- Create index on display_order for efficient sorting
CREATE INDEX idx_cards_display_order ON cards(display_order);

-- Seed data: Example cards with photos bundled in static/img/cardstack
-- Note: Only insert if table is empty to avoid duplicates on re-run
INSERT INTO cards (title, description, image_url, display_order)
SELECT * FROM (VALUES
    ('Mountain Vista', 'Breathtaking views from the highest peaks, where the air is crisp and the horizon endless.', '/img/cardstack/mountain-vista.webp', 1),
    ('Ocean Waves', 'The rhythmic dance of waves meeting shore, a timeless symphony of nature.', '/img/cardstack/ocean-waves.webp', 2),
    ('Forest Path', 'Wandering through ancient woods, where sunlight filters through emerald canopies.', '/img/cardstack/forest-path.webp', 3),
    ('Desert Dunes', 'Golden sands sculpted by wind, creating an ever-changing landscape of beauty.', '/img/cardstack/desert-dunes.webp', 4),
    ('City Lights', 'Urban brilliance illuminating the night, a testament to human achievement.', '/img/cardstack/city-lights.webp', 5),
    ('Northern Lights', 'Aurora borealis painting the sky with ethereal colours, nature''s greatest light show.', '/img/cardstack/northern-lights.webp', 6)
) AS v(title, description, image_url, display_order)
WHERE NOT EXISTS (SELECT 1 FROM cards);

-- Query to verify data
-- SELECT * FROM cards ORDER BY display_order;
