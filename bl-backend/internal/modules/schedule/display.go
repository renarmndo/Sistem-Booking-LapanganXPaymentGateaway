package schedule

import (
	"context"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"

	"sistem-booking/pkg/response"
	"sistem-booking/pkg/timeutil"
)

const (
	defaultDisplayDays = 4
	maxDisplayDays     = 7
)

// DisplayField is a minimal public field summary for the TV schedule board.
type DisplayField struct {
	ID          uint   `json:"id"`
	Name        string `json:"name"`
	SurfaceType string `json:"surface_type"`
}

// DisplayFieldLister lists active public fields ordered for the TV display board.
type DisplayFieldLister interface {
	ListActiveDisplayFields(ctx context.Context) ([]DisplayField, error)
}

// DisplaySlotLabelProvider returns privacy-safe display labels (e.g. short team/booker name)
// keyed by "HH:MM" start time for active bookings on a field and date.
type DisplaySlotLabelProvider interface {
	GetPublicSlotLabels(ctx context.Context, fieldID uint, date time.Time) (map[string]string, error)
}

type DisplaySlot struct {
	StartTime string     `json:"start_time"`
	EndTime   string     `json:"end_time"`
	Price     int64      `json:"price"`
	Status    SlotStatus `json:"status"`
	Label     string     `json:"label,omitempty"`
}

type DisplayFieldDay struct {
	FieldID        uint          `json:"field_id"`
	FieldName      string        `json:"field_name"`
	SurfaceType    string        `json:"surface_type"`
	AvailableCount int           `json:"available_count"`
	BookedCount    int           `json:"booked_count"`
	LockedCount    int           `json:"locked_count"`
	BlockedCount   int           `json:"blocked_count"`
	TotalCount     int           `json:"total_count"`
	Slots          []DisplaySlot `json:"slots"`
}

type DisplayDay struct {
	Date      string            `json:"date"`
	DayOffset int               `json:"day_offset"`
	Hours     []string          `json:"hours"`
	Fields    []DisplayFieldDay `json:"fields"`
}

type DisplayBoardResponse struct {
	ServerTime string         `json:"server_time"`
	Timezone   string         `json:"timezone"`
	Fields     []DisplayField `json:"fields"`
	Days       []DisplayDay   `json:"days"`
}

func (s *service) SetDisplayDeps(fieldLister DisplayFieldLister, labelProvider DisplaySlotLabelProvider) {
	s.displayFields = fieldLister
	s.displayLabels = labelProvider
}

func (s *service) GetDisplayBoard(ctx context.Context, days int) (*DisplayBoardResponse, error) {
	if days <= 0 {
		days = defaultDisplayDays
	}
	if days > maxDisplayDays {
		days = maxDisplayDays
	}

	now := s.now().In(timeutil.WIB)
	today := timeutil.StartOfDay(now)

	var activeFields []DisplayField
	if s.displayFields != nil {
		var err error
		activeFields, err = s.displayFields.ListActiveDisplayFields(ctx)
		if err != nil {
			return nil, err
		}
	}
	if activeFields == nil {
		activeFields = []DisplayField{}
	}

	boardDays := make([]DisplayDay, 0, days)
	for offset := 0; offset < days; offset++ {
		targetDate := today.AddDate(0, 0, offset)
		dateStr := targetDate.Format(timeutil.DateLayout)

		hourSet := make(map[string]struct{})
		fieldDays := make([]DisplayFieldDay, 0, len(activeFields))

		for _, f := range activeFields {
			slots, err := s.GetAvailability(ctx, f.ID, dateStr)
			if err != nil {
				// Skip individual field error gracefully so the TV board stays resilient
				continue
			}

			var bookingLabels map[string]string
			if s.displayLabels != nil {
				if lbls, lerr := s.displayLabels.GetPublicSlotLabels(ctx, f.ID, targetDate); lerr == nil {
					bookingLabels = lbls
				}
			}

			blockReasons := s.blockReasonsForDay(ctx, f.ID, targetDate)

			fd := DisplayFieldDay{
				FieldID:     f.ID,
				FieldName:   f.Name,
				SurfaceType: f.SurfaceType,
				TotalCount:  len(slots),
				Slots:       make([]DisplaySlot, 0, len(slots)),
			}

			for _, sl := range slots {
				hourSet[sl.StartTime] = struct{}{}
				var label string
				switch sl.Status {
				case SlotAvailable:
					fd.AvailableCount++
				case SlotBooked:
					fd.BookedCount++
					if bookingLabels != nil {
						label = SanitizeDisplayLabel(bookingLabels[sl.StartTime])
					}
				case SlotLocked:
					fd.LockedCount++
					if bookingLabels != nil {
						label = SanitizeDisplayLabel(bookingLabels[sl.StartTime])
					}
				case SlotBlocked:
					fd.BlockedCount++
					label = SanitizeDisplayLabel(blockReasons[sl.StartTime])
				}

				fd.Slots = append(fd.Slots, DisplaySlot{
					StartTime: sl.StartTime,
					EndTime:   sl.EndTime,
					Price:     sl.Price,
					Status:    sl.Status,
					Label:     label,
				})
			}

			fieldDays = append(fieldDays, fd)
		}

		hours := make([]string, 0, len(hourSet))
		for h := range hourSet {
			hours = append(hours, h)
		}
		sort.Strings(hours)

		boardDays = append(boardDays, DisplayDay{
			Date:      dateStr,
			DayOffset: offset,
			Hours:     hours,
			Fields:    fieldDays,
		})
	}

	return &DisplayBoardResponse{
		ServerTime: now.Format(time.RFC3339),
		Timezone:   "Asia/Jakarta",
		Fields:     activeFields,
		Days:       boardDays,
	}, nil
}

func (s *service) blockReasonsForDay(ctx context.Context, fieldID uint, date time.Time) map[string]string {
	out := map[string]string{}
	if s.blocks == nil {
		return out
	}
	dayStart := timeutil.StartOfDay(date)
	dayEnd := dayStart.Add(24 * time.Hour)
	blocks, err := s.blocks.FindByFieldAndRange(ctx, fieldID, dayStart, dayEnd)
	if err != nil || len(blocks) == 0 {
		return out
	}
	for hour := 0; hour < 24; hour++ {
		slotStart := dayStart.Add(time.Duration(hour) * time.Hour)
		slotEnd := slotStart.Add(time.Hour)
		for _, blk := range blocks {
			if slotStart.Before(blk.EndDatetime) && slotEnd.After(blk.StartDatetime) {
				out[slotStart.Format("15:04")] = blk.Reason
				break
			}
		}
	}
	return out
}

// SanitizeDisplayLabel trims and shortens public display labels so they remain clean
// and readable on a TV monitor while avoiding full-name or PII leakage.
func SanitizeDisplayLabel(raw string) string {
	cleaned := strings.TrimSpace(raw)
	if cleaned == "" {
		return ""
	}
	cleaned = strings.Join(strings.Fields(cleaned), " ")
	runes := []rune(cleaned)
	if len(runes) > 18 {
		return string(runes[:17]) + "…"
	}
	return cleaned
}

func (h *Handler) GetDisplayBoard(w http.ResponseWriter, r *http.Request) {
	days := defaultDisplayDays
	if rawDays := strings.TrimSpace(r.URL.Query().Get("days")); rawDays != "" {
		if parsed, err := strconv.Atoi(rawDays); err == nil && parsed > 0 {
			days = parsed
		}
	}

	res, err := h.svc.GetDisplayBoard(r.Context(), days)
	if err != nil {
		status, body := response.FromError(err)
		writeJSON(w, status, body)
		return
	}

	status, body := response.Success("Papan jadwal realtime", res)
	writeJSON(w, status, body)
}
