package setting

import "time"

type Setting struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	SettingKey   string    `gorm:"size:100;uniqueIndex;not null" json:"setting_key"`
	SettingValue string    `gorm:"size:255;not null" json:"setting_value"`
	Description  string    `gorm:"size:255" json:"description"`
	UpdatedBy    *uint     `gorm:"index" json:"updated_by,omitempty"`
	UpdatedAt    time.Time `gorm:"not null" json:"updated_at"`
}

func (Setting) TableName() string { return "settings" }

type SettingLog struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	SettingID  uint      `gorm:"not null;index" json:"setting_id"`
	ActorID    *uint     `gorm:"index" json:"actor_id,omitempty"`
	SettingKey string    `gorm:"size:100;not null" json:"setting_key"`
	OldValue   *string   `gorm:"size:255" json:"old_value,omitempty"`
	NewValue   string    `gorm:"size:255;not null" json:"new_value"`
	Note       string    `gorm:"size:255" json:"note,omitempty"`
	CreatedAt  time.Time `gorm:"not null;index" json:"created_at"`
}

func (SettingLog) TableName() string { return "setting_logs" }

type SettingLogItem struct {
	ID         uint      `json:"id"`
	SettingID  uint      `json:"setting_id"`
	ActorID    *uint     `json:"actor_id,omitempty"`
	ActorName  string    `json:"actor_name"`
	SettingKey string    `json:"setting_key"`
	OldValue   *string   `json:"old_value,omitempty"`
	NewValue   string    `json:"new_value"`
	Note       string    `json:"note,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}
