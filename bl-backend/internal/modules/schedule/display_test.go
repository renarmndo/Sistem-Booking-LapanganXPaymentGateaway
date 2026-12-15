package schedule

import (
	"context"
	"testing"
	"time"

	"sistem-booking/pkg/timeutil"
)

type stubDisplayFieldLister struct {
	fields []DisplayField
}

func (s *stubDisplayFieldLister) ListActiveDisplayFields(_ context.Context) ([]DisplayField, error) {
	return s.fields, nil
}

type stubDisplayLabelProvider struct {
	labels map[string]string
}

func (s *stubDisplayLabelProvider) GetPublicSlotLabels(_ context.Context, _ uint, _ time.Time) (map[string]string, error) {
	return s.labels, nil
}

type stubDisplayFieldProvider struct{}

func (stubDisplayFieldProvider) GetScheduleInfo(_ context.Context, fieldID uint, _ uint8) (*FieldScheduleInfo, error) {
	return &FieldScheduleInfo{
		ID:        fieldID,
		IsActive:  true,
		OpenTime:  "08:00:00",
		CloseTime: "12:00:00",
		IsClosed:  false,
		HasHours:  true,
	}, nil
}

func (stubDisplayFieldProvider) ResolvePrice(_ context.Context, _ uint, _ time.Time, _ time.Time) (int64, error) {
	return 150000, nil
}

type stubDisplayOccupancy struct{}

func (stubDisplayOccupancy) GetOccupiedSlots(_ context.Context, _ uint, _ time.Time) (map[string]SlotStatus, error) {
	return map[string]SlotStatus{
		"10:00": SlotBooked,
		"11:00": SlotLocked,
	}, nil
}

func TestGetDisplayBoard(t *testing.T) {
	svc := NewService(stubDisplayFieldProvider{}, nil, stubDisplayOccupancy{}).(*service)
	svc.now = func() time.Time {
		return time.Date(2026, 12, 15, 9, 15, 0, 0, timeutil.WIB)
	}
	svc.SetDisplayDeps(
		&stubDisplayFieldLister{fields: []DisplayField{
			{ID: 1, Name: "Lapangan 1", SurfaceType: "Vinyl"},
		}},
		&stubDisplayLabelProvider{labels: map[string]string{
			"10:00": "Tim Garuda Nusantara FC",
			"11:00": "  Budi  ",
		}},
	)

	board, err := svc.GetDisplayBoard(context.Background(), 4)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(board.Days) != 4 {
		t.Fatalf("expected 4 days, got %d", len(board.Days))
	}
	if board.Days[0].Date != "2026-12-15" || board.Days[3].Date != "2026-12-18" {
		t.Fatalf("unexpected day range: %s .. %s", board.Days[0].Date, board.Days[3].Date)
	}
	if len(board.Days[0].Fields) != 1 {
		t.Fatalf("expected 1 field, got %d", len(board.Days[0].Fields))
	}

	fd := board.Days[0].Fields[0]
	if fd.TotalCount != 4 {
		t.Fatalf("expected 4 slots, got %d", fd.TotalCount)
	}
	if fd.BookedCount != 1 || fd.LockedCount != 1 {
		t.Fatalf("expected 1 booked & 1 locked, got booked=%d locked=%d", fd.BookedCount, fd.LockedCount)
	}
	// Check truncation and sanitization of public display label
	if fd.Slots[2].Label != "Tim Garuda Nusant…" {
		t.Fatalf("unexpected sanitized label: %q", fd.Slots[2].Label)
	}
	if fd.Slots[3].Label != "Budi" {
		t.Fatalf("unexpected label for locked slot: %q", fd.Slots[3].Label)
	}

	// Clamping > 7 days
	clamped, err := svc.GetDisplayBoard(context.Background(), 99)
	if err != nil {
		t.Fatalf("unexpected error on clamp: %v", err)
	}
	if len(clamped.Days) != maxDisplayDays {
		t.Fatalf("expected clamped %d days, got %d", maxDisplayDays, len(clamped.Days))
	}
}
