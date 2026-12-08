ALTER TABLE settings
    ADD COLUMN updated_by BIGINT UNSIGNED NULL AFTER description,
    ADD KEY idx_settings_updated_by (updated_by),
    ADD CONSTRAINT fk_settings_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE setting_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    setting_id BIGINT UNSIGNED NOT NULL,
    actor_id BIGINT UNSIGNED NULL,
    setting_key VARCHAR(100) NOT NULL,
    old_value VARCHAR(255) NULL,
    new_value VARCHAR(255) NOT NULL,
    note VARCHAR(255) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_setting_logs_setting_id (setting_id),
    KEY idx_setting_logs_actor_id (actor_id),
    KEY idx_setting_logs_created_at (created_at),
    CONSTRAINT fk_setting_logs_setting_id FOREIGN KEY (setting_id) REFERENCES settings (id) ON DELETE CASCADE,
    CONSTRAINT fk_setting_logs_actor_id FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
