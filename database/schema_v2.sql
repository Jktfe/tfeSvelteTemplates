-- TFE Svelte Templates - Database Schema v2
-- Extension to add support for Marquee, ExpandingCard, and LinkImageHover components
-- Run this after schema.sql to add additional tables

-- ==================================================
-- TESTIMONIALS TABLE (for Marquee components)
-- ==================================================

DROP TABLE IF EXISTS testimonials CASCADE;

CREATE TABLE testimonials (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL,
    quote TEXT NOT NULL,
    avatar VARCHAR(10) DEFAULT '👤',
    category VARCHAR(50) DEFAULT 'general',
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_testimonials_display_order ON testimonials(display_order);
CREATE INDEX idx_testimonials_category ON testimonials(category);

-- Seed testimonials data
INSERT INTO testimonials (name, role, company, quote, avatar, category, display_order)
SELECT * FROM (VALUES
    -- Static marquee testimonials
    ('Sarah Chen', 'Product Designer', 'TechCorp', 'These components saved us weeks of development time. Absolutely brilliant!', '👩‍💼', 'static', 1),
    ('James Rodriguez', 'Engineering Lead', 'StartupXYZ', 'Clean, performant, and beautifully designed. Exactly what we needed.', '👨‍💻', 'static', 2),
    ('Emily Watson', 'Frontend Developer', 'DesignStudio', 'The TypeScript support and documentation are top-notch. Highly recommend!', '👩‍🎨', 'static', 3),
    ('Michael Park', 'CTO', 'InnovateLabs', 'Production-ready components that just work. Our team loves them!', '👨‍💼', 'static', 4),
    ('Lisa Thompson', 'UI Engineer', 'CloudSystems', 'Responsive, accessible, and easy to customise. Perfect for our projects.', '👩‍🔬', 'static', 5),
    -- Interactive/draggable marquee testimonials
    ('Alex Morgan', 'UX Designer', 'TechFlow', 'The drag interaction is incredibly smooth and intuitive!', '👨‍💼', 'interactive', 6),
    ('Sophia Chen', 'Product Manager', 'InnovateHub', 'Users love being able to control the marquee speed themselves.', '👩‍💻', 'interactive', 7),
    ('Marcus Johnson', 'Developer', 'CodeCraft', 'Easy to implement and the momentum feels natural.', '👨‍🔬', 'interactive', 8),
    ('Emma Wilson', 'Marketing Lead', 'BrandBoost', 'Perfect for showcasing content in an engaging way!', '👩‍💼', 'interactive', 9)
) AS v(name, role, company, quote, avatar, category, display_order)
WHERE NOT EXISTS (SELECT 1 FROM testimonials);

-- ==================================================
-- EXPANDING_CARDS TABLE (for ExpandingCard component)
-- ==================================================

DROP TABLE IF EXISTS expanding_cards CASCADE;

CREATE TABLE expanding_cards (
    id SERIAL PRIMARY KEY,
    heading VARCHAR(255) NOT NULL,
    compact_text TEXT NOT NULL,
    expanded_text TEXT NOT NULL,
    image_url TEXT NOT NULL,
    image_alt VARCHAR(255) NOT NULL,
    bg_color VARCHAR(50) DEFAULT '#ecfccb',
    category VARCHAR(50) DEFAULT 'general',
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_expanding_cards_display_order ON expanding_cards(display_order);
CREATE INDEX idx_expanding_cards_category ON expanding_cards(category);

-- Seed expanding cards data
INSERT INTO expanding_cards (heading, compact_text, expanded_text, image_url, image_alt, bg_color, category, display_order)
SELECT * FROM (VALUES
    (
        'The view from the top',
        'Four hours up',
        'You will be told it is worth it for the whole climb, mostly by people who are not carrying anything. Then the cloud drops below you, everyone goes quiet, and it is.',
        '/img/cardstack/mountain-vista.webp',
        'Snowy peaks above a sea of cloud',
        '#fbf7ee',
        'nature',
        1
    ),
    (
        'The sea, again',
        'It has not stopped',
        'We watched one wave come in, then another, to see if it would do anything different. Two hours later the chips were cold and nobody wanted to leave.',
        '/img/cardstack/ocean-waves.webp',
        'A wave breaking on a pale beach, seen from above',
        '#e8ecf0',
        'nature',
        2
    ),
    (
        'The short cut',
        'Ten minutes, he said',
        'It is a lovely path. The light comes through the trees, the ground is soft, and after the third identical clearing you stop asking how much further.',
        '/img/cardstack/forest-path.webp',
        'A path between tall trees with sun coming through',
        '#eef0e6',
        'nature',
        3
    ),
    (
        'No shade whatsoever',
        'Bring the hat',
        'From the car park the rocks look close. They are not close. They stay exactly the same size for an hour, and then all at once they are enormous.',
        '/img/cardstack/desert-dunes.webp',
        'Red rock towers across a desert plain',
        '#f4ead2',
        'nature',
        4
    )
) AS v(heading, compact_text, expanded_text, image_url, image_alt, bg_color, category, display_order)
WHERE NOT EXISTS (SELECT 1 FROM expanding_cards);

-- ==================================================
-- LINK_PREVIEWS TABLE (for LinkImageHover component)
-- ==================================================

DROP TABLE IF EXISTS link_previews CASCADE;

CREATE TABLE link_previews (
    id SERIAL PRIMARY KEY,
    text VARCHAR(255) NOT NULL,
    href TEXT NOT NULL,
    image_url TEXT NOT NULL,
    image_alt VARCHAR(255) NOT NULL,
    image_width VARCHAR(50) DEFAULT 'h-44 w-44',
    target VARCHAR(20) DEFAULT '_blank',
    category VARCHAR(50) NOT NULL,
    description TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_link_previews_category ON link_previews(category);
CREATE INDEX idx_link_previews_display_order ON link_previews(display_order);

-- Seed link previews data
INSERT INTO link_previews (text, href, image_url, image_alt, category, display_order)
SELECT * FROM (VALUES
    -- City links (pictures from static/img/demo)
    ('Mumbai', 'https://en.wikipedia.org/wiki/Mumbai', '/img/demo/mumbai.svg', 'Mumbai City', 'cities', 1),
    ('New York', 'https://en.wikipedia.org/wiki/New_York_City', '/img/demo/new-york.svg', 'New York City', 'cities', 2),
    ('Tokyo', 'https://en.wikipedia.org/wiki/Tokyo', '/img/demo/tokyo.svg', 'Tokyo City', 'cities', 3),
    ('London', 'https://en.wikipedia.org/wiki/London', '/img/demo/london.svg', 'London City', 'cities', 4),
    -- Nature links
    ('Mount Everest', 'https://en.wikipedia.org/wiki/Mount_Everest', '/img/demo/everest.svg', 'Mount Everest peak', 'nature', 5),
    ('Amazon Rainforest', 'https://en.wikipedia.org/wiki/Amazon_rainforest', '/img/demo/rainforest.svg', 'Amazon Rainforest canopy', 'nature', 6),
    ('Great Barrier Reef', 'https://en.wikipedia.org/wiki/Great_Barrier_Reef', '/img/demo/barrier-reef.svg', 'Great Barrier Reef coral', 'nature', 7)
) AS v(text, href, image_url, image_alt, category, display_order)
WHERE NOT EXISTS (SELECT 1 FROM link_previews);

-- ==================================================
-- VERIFICATION QUERIES
-- ==================================================

-- Uncomment to verify data after running migration:
-- SELECT COUNT(*) as total_testimonials FROM testimonials;
-- SELECT COUNT(*) as total_expanding_cards FROM expanding_cards;
-- SELECT COUNT(*) as total_link_previews FROM link_previews;
