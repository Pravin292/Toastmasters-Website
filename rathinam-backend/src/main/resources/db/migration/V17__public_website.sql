-- Rathinam Toastmasters Digital Platform
-- Migration V17: the public website.
--
-- Additive only: new tables, and new columns with safe defaults on existing tables. No data is changed or removed.
-- Nothing becomes public by itself: meetings, albums, council profiles and settings are hidden until an officer
-- publishes them, so existing (or demo) records never appear on the public website by accident.

-- ---------------------------------------------------------------------------------------------------------------
-- Meetings: what the public website may show about a meeting.
ALTER TABLE meetings
    ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN slug VARCHAR(220) NULL,
    ADD COLUMN highlights TEXT NULL,
    ADD COLUMN announcements TEXT NULL,
    ADD COLUMN special_guests VARCHAR(500) NULL;
CREATE UNIQUE INDEX idx_meetings_slug ON meetings (slug) WHERE slug IS NOT NULL;
CREATE INDEX idx_meetings_published_start ON meetings (published, meeting_start);

-- ---------------------------------------------------------------------------------------------------------------
-- Albums (the existing archive_meetings): a category, a public switch, and the meeting they belong to, so a meeting
-- and its album are one linked pair of records rather than two copies of the same information.
ALTER TABLE archive_meetings
    ADD COLUMN category VARCHAR(30) NOT NULL DEFAULT 'MEETING',
    ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN slug VARCHAR(220) NULL,
    ADD COLUMN meeting_id UUID NULL,
    ADD CONSTRAINT chk_archive_meetings_category CHECK (category IN ('MEETING', 'SPECIAL_EVENT', 'LEADERSHIP', 'CLUB_ACTIVITY')),
    ADD CONSTRAINT fk_archive_meetings_meeting FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX idx_archive_meetings_slug ON archive_meetings (slug) WHERE slug IS NOT NULL;
CREATE INDEX idx_archive_meetings_meeting ON archive_meetings (meeting_id);
CREATE INDEX idx_archive_meetings_published ON archive_meetings (published, meeting_date DESC);

-- Photographs: an explicit order within their album.
ALTER TABLE gallery_images
    ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
CREATE INDEX idx_gallery_images_order ON gallery_images (archive_meeting_id, sort_order, created_at);

-- ---------------------------------------------------------------------------------------------------------------
-- Executive Council: leadership terms and the office bearers of each term.
CREATE TABLE leadership_terms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label VARCHAR(60) NOT NULL,
    starts_on DATE NULL,
    ends_on DATE NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    president_message TEXT NULL,
    president_message_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL
);
CREATE UNIQUE INDEX idx_leadership_terms_label ON leadership_terms (label);
-- At most one current term.
CREATE UNIQUE INDEX idx_leadership_terms_current ON leadership_terms (is_current) WHERE is_current;

CREATE TABLE council_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    term_id UUID NOT NULL,
    position VARCHAR(40) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    bio TEXT NULL,
    message TEXT NULL,
    linkedin_url VARCHAR(300) NULL,
    photo_stored_name VARCHAR(100) NULL,
    photo_content_type VARCHAR(50) NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT fk_council_members_term FOREIGN KEY (term_id) REFERENCES leadership_terms(id) ON DELETE CASCADE,
    CONSTRAINT chk_council_members_position CHECK (position IN (
        'PRESIDENT', 'VP_EDUCATION', 'VP_MEMBERSHIP', 'VP_PUBLIC_RELATIONS', 'SECRETARY', 'TREASURER', 'SERGEANT_AT_ARMS'))
);
CREATE INDEX idx_council_members_term ON council_members (term_id, sort_order);

-- ---------------------------------------------------------------------------------------------------------------
-- Enquiries from the public website. Never exposed through a public endpoint.
CREATE TABLE guest_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    department VARCHAR(150) NOT NULL,
    year_of_study VARCHAR(30) NOT NULL,
    preferred_date DATE NULL,
    interest TEXT NULL,
    consent_given BOOLEAN NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    internal_notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT chk_guest_registrations_status CHECK (status IN ('PENDING', 'CONTACTED', 'RESOLVED')),
    CONSTRAINT chk_guest_registrations_consent CHECK (consent_given)
);
CREATE INDEX idx_guest_registrations_created ON guest_registrations (created_at DESC);
CREATE INDEX idx_guest_registrations_email ON guest_registrations (lower(email), created_at DESC);

CREATE TABLE contact_enquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    subject VARCHAR(30) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    internal_notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT chk_contact_enquiries_subject CHECK (subject IN ('GENERAL', 'MEMBERSHIP', 'MEETING_INFO', 'COLLABORATION', 'OTHER')),
    CONSTRAINT chk_contact_enquiries_status CHECK (status IN ('PENDING', 'CONTACTED', 'RESOLVED'))
);
CREATE INDEX idx_contact_enquiries_created ON contact_enquiries (created_at DESC);
CREATE INDEX idx_contact_enquiries_email ON contact_enquiries (lower(email), created_at DESC);

-- ---------------------------------------------------------------------------------------------------------------
-- Website settings (contact details, social links, meeting schedule, page copy, FAQs ...), one row per key.
-- A value appears on the public website only once it is marked verified (approved by the club).
CREATE TABLE site_settings (
    setting_key VARCHAR(80) PRIMARY KEY,
    setting_value TEXT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL
);
