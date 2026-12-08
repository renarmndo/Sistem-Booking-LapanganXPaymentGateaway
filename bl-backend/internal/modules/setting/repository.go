package setting

import (
	"context"
	"errors"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type Repository interface {
	FindByKey(ctx context.Context, key string) (*Setting, error)
	ListAll(ctx context.Context) ([]Setting, error)
	Upsert(ctx context.Context, key, value, description string, actorID *uint) error
	ListLogs(ctx context.Context, limit int) ([]SettingLogItem, error)
}

type gormRepository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &gormRepository{db: db}
}

func (r *gormRepository) FindByKey(ctx context.Context, key string) (*Setting, error) {
	var s Setting
	err := r.db.WithContext(ctx).Where("setting_key = ?", key).First(&s).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func (r *gormRepository) ListAll(ctx context.Context) ([]Setting, error) {
	var items []Setting
	err := r.db.WithContext(ctx).Order("setting_key ASC").Find(&items).Error
	return items, err
}

func (r *gormRepository) Upsert(ctx context.Context, key, value, description string, actorID *uint) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing Setting
		err := tx.Where("setting_key = ?", key).First(&existing).Error
		isNew := errors.Is(err, gorm.ErrRecordNotFound)
		if err != nil && !isNew {
			return err
		}

		// Skip update & log when value and description are identical
		if !isNew && existing.SettingValue == value && existing.Description == description {
			return nil
		}

		item := Setting{
			SettingKey:   key,
			SettingValue: value,
			Description:  description,
			UpdatedBy:    actorID,
		}
		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "setting_key"}},
			DoUpdates: clause.AssignmentColumns([]string{"setting_value", "description", "updated_by", "updated_at"}),
		}).Create(&item).Error; err != nil {
			return err
		}

		settingID := item.ID
		if !isNew {
			settingID = existing.ID
		} else if settingID == 0 {
			var reloaded Setting
			if err := tx.Where("setting_key = ?", key).First(&reloaded).Error; err != nil {
				return err
			}
			settingID = reloaded.ID
		}

		// Only record an audit log when the setting is newly created or its value changed
		if isNew || existing.SettingValue != value {
			var oldVal *string
			if !isNew {
				v := existing.SettingValue
				oldVal = &v
			}
			logEntry := SettingLog{
				SettingID:  settingID,
				ActorID:    actorID,
				SettingKey: key,
				OldValue:   oldVal,
				NewValue:   value,
			}
			if err := tx.Create(&logEntry).Error; err != nil {
				return err
			}
		}

		return nil
	})
}

func (r *gormRepository) ListLogs(ctx context.Context, limit int) ([]SettingLogItem, error) {
	if limit <= 0 || limit > 100 {
		limit = 30
	}
	var items []SettingLogItem
	err := r.db.WithContext(ctx).
		Table("setting_logs sl").
		Select("sl.id, sl.setting_id, sl.actor_id, COALESCE(u.name, 'Sistem') AS actor_name, sl.setting_key, sl.old_value, sl.new_value, COALESCE(sl.note, '') AS note, sl.created_at").
		Joins("LEFT JOIN users u ON u.id = sl.actor_id").
		Order("sl.created_at DESC, sl.id DESC").
		Limit(limit).
		Scan(&items).Error
	return items, err
}
