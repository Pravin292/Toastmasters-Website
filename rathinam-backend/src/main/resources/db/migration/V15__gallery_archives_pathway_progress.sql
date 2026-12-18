-- Rathinam Toastmasters Digital Platform
-- Migration V15: photo gallery, meeting archives, and verified Pathways level records.
-- Image files live on disk / object storage; the database keeps only their metadata.

CREATE TABLE archive_meetings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    meeting_date DATE NOT NULL,
    meeting_number INTEGER NULL,
    theme VARCHAR(255) NULL,
    description TEXT NULL,
    cover_image_id UUID NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL
);
CREATE INDEX idx_archive_meetings_date ON archive_meetings (meeting_date DESC);
CREATE UNIQUE INDEX idx_archive_meetings_number ON archive_meetings (meeting_number) WHERE meeting_number IS NOT NULL;

CREATE TABLE gallery_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    archive_meeting_id UUID NULL,
    event_name VARCHAR(200) NULL,
    caption VARCHAR(300) NULL,
    description TEXT NULL,
    taken_on DATE NOT NULL DEFAULT CURRENT_DATE,
    stored_name VARCHAR(100) NOT NULL UNIQUE,
    original_name VARCHAR(255) NULL,
    content_type VARCHAR(50) NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT fk_gallery_images_meeting FOREIGN KEY (archive_meeting_id) REFERENCES archive_meetings(id) ON DELETE SET NULL
);
CREATE INDEX idx_gallery_images_meeting ON gallery_images (archive_meeting_id);
CREATE INDEX idx_gallery_images_taken ON gallery_images (taken_on DESC, created_at DESC);

ALTER TABLE archive_meetings
    ADD CONSTRAINT fk_archive_meetings_cover FOREIGN KEY (cover_image_id) REFERENCES gallery_images(id) ON DELETE SET NULL;

-- One row per member, pathway and level. Only VERIFIED rows ever count as completed.
CREATE TABLE pathway_level_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    pathway_code VARCHAR(50) NOT NULL,
    level INTEGER NOT NULL,
    completed_on DATE NULL,
    source VARCHAR(30) NOT NULL,
    source_ref VARCHAR(300) NULL,
    verification_status VARCHAR(20) NOT NULL,
    verified_at TIMESTAMPTZ NULL,
    verified_by VARCHAR(100) NULL,
    note VARCHAR(500) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT fk_level_records_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE RESTRICT,
    CONSTRAINT chk_level_records_level CHECK (level BETWEEN 1 AND 5),
    CONSTRAINT chk_level_records_status CHECK (verification_status IN ('VERIFIED', 'NOT_VERIFIED', 'NEEDS_REVIEW'))
);
CREATE UNIQUE INDEX idx_level_records_unique ON pathway_level_records (member_id, pathway_code, level);

CREATE TABLE data_import_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_name VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NULL,
    rows_read INTEGER NOT NULL,
    rows_created INTEGER NOT NULL,
    rows_unchanged INTEGER NOT NULL,
    rows_for_review INTEGER NOT NULL,
    rows_unmatched INTEGER NOT NULL,
    imported_by VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL
);
