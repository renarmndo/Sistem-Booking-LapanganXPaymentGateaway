DROP TABLE IF EXISTS setting_logs;

ALTER TABLE settings
    DROP FOREIGN KEY fk_settings_updated_by,
    DROP INDEX idx_settings_updated_by,
    DROP COLUMN updated_by;
