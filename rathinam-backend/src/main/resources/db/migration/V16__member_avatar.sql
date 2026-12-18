-- A member's own profile photograph (stored as a file, like the gallery photographs).
ALTER TABLE members ADD COLUMN avatar_file VARCHAR(100) NULL;
