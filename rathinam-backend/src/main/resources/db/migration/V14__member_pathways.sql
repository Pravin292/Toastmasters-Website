-- Rathinam Toastmasters Digital Platform
-- Migration V14: the Toastmasters Pathways learning path each member is following.
-- One active pathway per member, at one of five levels.

CREATE TABLE member_pathways (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    pathway_code VARCHAR(50) NOT NULL,
    current_level INTEGER NOT NULL DEFAULT 1,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NULL,
    updated_by VARCHAR(100) NULL,
    CONSTRAINT fk_member_pathways_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE RESTRICT,
    CONSTRAINT chk_member_pathways_level CHECK (current_level BETWEEN 1 AND 5)
);

CREATE UNIQUE INDEX idx_member_pathways_member_unique ON member_pathways (member_id);
CREATE INDEX idx_member_pathways_code ON member_pathways (pathway_code);
