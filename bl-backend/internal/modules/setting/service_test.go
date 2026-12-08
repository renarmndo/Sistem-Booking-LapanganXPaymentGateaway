package setting

import (
	"context"
	"testing"
	"time"
)

type memSettingRepo struct {
	items map[string]Setting
	logs  []SettingLogItem
}

func (m *memSettingRepo) FindByKey(_ context.Context, key string) (*Setting, error) {
	s, ok := m.items[key]
	if !ok {
		return nil, nil
	}
	return &s, nil
}

func (m *memSettingRepo) ListAll(_ context.Context) ([]Setting, error) {
	out := make([]Setting, 0, len(m.items))
	for _, s := range m.items {
		out = append(out, s)
	}
	return out, nil
}

func (m *memSettingRepo) Upsert(_ context.Context, key, value, description string, actorID *uint) error {
	existing, exists := m.items[key]
	if exists && existing.SettingValue == value && existing.Description == description {
		return nil
	}
	id := existing.ID
	if !exists {
		id = uint(len(m.items) + 1)
	}
	m.items[key] = Setting{
		ID:           id,
		SettingKey:   key,
		SettingValue: value,
		Description:  description,
		UpdatedBy:    actorID,
		UpdatedAt:    time.Now(),
	}
	if !exists || existing.SettingValue != value {
		var oldVal *string
		if exists {
			v := existing.SettingValue
			oldVal = &v
		}
		m.logs = append([]SettingLogItem{{
			ID:         uint(len(m.logs) + 1),
			SettingID:  id,
			ActorID:    actorID,
			ActorName:  "Admin",
			SettingKey: key,
			OldValue:   oldVal,
			NewValue:   value,
			CreatedAt:  time.Now(),
		}}, m.logs...)
	}
	return nil
}

func (m *memSettingRepo) ListLogs(_ context.Context, limit int) ([]SettingLogItem, error) {
	if limit > 0 && len(m.logs) > limit {
		return m.logs[:limit], nil
	}
	return m.logs, nil
}

type memCache struct {
	data map[string][]byte
}

func (c *memCache) Get(_ context.Context, key string) ([]byte, bool, error) {
	v, ok := c.data[key]
	return v, ok, nil
}

func (c *memCache) Set(_ context.Context, key string, value []byte, _ time.Duration) error {
	c.data[key] = value
	return nil
}

func (c *memCache) DeleteByPrefix(_ context.Context, prefix string) error {
	delete(c.data, prefix)
	return nil
}

func TestSettingService(t *testing.T) {
	repo := &memSettingRepo{items: map[string]Setting{
		"booking.slot_minutes": {ID: 1, SettingKey: "booking.slot_minutes", SettingValue: "60"},
	}}
	svc := NewService(repo, &memCache{data: map[string][]byte{}})
	ctx := context.Background()
	adminID := uint(42)

	if got := svc.GetInt(ctx, "booking.slot_minutes", 30); got != 60 {
		t.Fatalf("expected 60, got %d", got)
	}
	if got := svc.GetInt(ctx, "booking.missing", 30); got != 30 {
		t.Fatalf("expected fallback 30, got %d", got)
	}
	if err := svc.Set(ctx, "booking.slot_minutes", "90", "updated", &adminID); err != nil {
		t.Fatal(err)
	}
	if got := svc.GetInt(ctx, "booking.slot_minutes", 60); got != 90 {
		t.Fatalf("expected 90 after update, got %d", got)
	}
	if repo.items["booking.slot_minutes"].UpdatedBy == nil || *repo.items["booking.slot_minutes"].UpdatedBy != adminID {
		t.Fatalf("expected updated_by=%d, got %v", adminID, repo.items["booking.slot_minutes"].UpdatedBy)
	}

	// Unchanged value should not append duplicate log
	if err := svc.Set(ctx, "booking.slot_minutes", "90", "updated", &adminID); err != nil {
		t.Fatal(err)
	}
	logs, err := svc.ListLogs(ctx, 10)
	if err != nil {
		t.Fatal(err)
	}
	if len(logs) != 1 {
		t.Fatalf("expected 1 audit log entry, got %d", len(logs))
	}
	if logs[0].OldValue == nil || *logs[0].OldValue != "60" || logs[0].NewValue != "90" {
		t.Fatalf("unexpected log diff: old=%v new=%s", logs[0].OldValue, logs[0].NewValue)
	}
}
