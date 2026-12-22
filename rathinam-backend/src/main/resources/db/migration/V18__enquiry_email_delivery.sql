-- Email notifications for the public website's forms. Each guest registration and contact message records whether
-- its email to the club has been sent, how many attempts were made and the last error, so a failed delivery is never
-- silent: the backend retries it, and officers can see it and resend it from the dashboard.
-- Rows that existed before this migration predate email and are marked SKIPPED, so nothing old is sent out.

ALTER TABLE guest_registrations
    ADD COLUMN email_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN email_attempts INT NOT NULL DEFAULT 0,
    ADD COLUMN email_last_error VARCHAR(500),
    ADD COLUMN email_sent_at TIMESTAMP,
    ADD COLUMN email_next_attempt_at TIMESTAMP,
    ADD CONSTRAINT chk_guest_registrations_email_status CHECK (email_status IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED')),
    ADD CONSTRAINT chk_guest_registrations_email_attempts CHECK (email_attempts >= 0);
UPDATE guest_registrations SET email_status = 'SKIPPED';

ALTER TABLE contact_enquiries
    ADD COLUMN email_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN email_attempts INT NOT NULL DEFAULT 0,
    ADD COLUMN email_last_error VARCHAR(500),
    ADD COLUMN email_sent_at TIMESTAMP,
    ADD COLUMN email_next_attempt_at TIMESTAMP,
    ADD CONSTRAINT chk_contact_enquiries_email_status CHECK (email_status IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED')),
    ADD CONSTRAINT chk_contact_enquiries_email_attempts CHECK (email_attempts >= 0);
UPDATE contact_enquiries SET email_status = 'SKIPPED';

-- The retry job looks for pending deliveries that are due.
CREATE INDEX idx_guest_registrations_email_due ON guest_registrations (email_next_attempt_at) WHERE email_status = 'PENDING';
CREATE INDEX idx_contact_enquiries_email_due ON contact_enquiries (email_next_attempt_at) WHERE email_status = 'PENDING';
