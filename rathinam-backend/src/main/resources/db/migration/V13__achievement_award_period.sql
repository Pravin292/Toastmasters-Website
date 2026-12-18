-- Rathinam Toastmasters Digital Platform
-- Migration V13: let a repeatable achievement be earned once per period (for example "Monthly Champion" each month).
--
-- Before this, the unique index treated every achievement without a meeting as earn-once, so a repeatable
-- badge such as MONTHLY_CHAMPION could only ever be given to a member one time, and viewing the championship twice
-- could fail with a duplicate-key error.

ALTER TABLE member_achievements ADD COLUMN award_period VARCHAR(7) NULL;  -- 'YYYY-MM'

DROP INDEX idx_member_achievements_unique_non_repeatable;
CREATE UNIQUE INDEX idx_member_achievements_unique_non_repeatable
    ON member_achievements (member_id, achievement_definition_id)
    WHERE meeting_id IS NULL AND award_period IS NULL;

CREATE UNIQUE INDEX idx_member_achievements_unique_period
    ON member_achievements (member_id, achievement_definition_id, award_period)
    WHERE award_period IS NOT NULL;
