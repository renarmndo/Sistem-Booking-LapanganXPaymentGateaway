import { StrictMode } from 'react'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DisplayBoardResponse } from '../types/display.types'
import { ScheduleDisplayPage } from './ScheduleDisplayPage'

const mockBoard: DisplayBoardResponse = {
  server_time: '2026-12-17T10:00:00+07:00',
  timezone: 'Asia/Jakarta',
  fields: [{ id: 1, name: 'Lapangan 1', surface_type: 'Vinyl' }],
  days: [
    {
      date: '2026-12-17',
      day_offset: 0,
      hours: ['10:00'],
      fields: [
        {
          field_id: 1,
          field_name: 'Lapangan 1',
          surface_type: 'Vinyl',
          available_count: 1,
          booked_count: 0,
          locked_count: 0,
          blocked_count: 0,
          total_count: 1,
          slots: [{ start_time: '10:00', end_time: '11:00', price: 150000, status: 'available' }],
        },
      ],
    },
    {
      date: '2026-12-18',
      day_offset: 1,
      hours: ['10:00'],
      fields: [
        {
          field_id: 1,
          field_name: 'Lapangan 1',
          surface_type: 'Vinyl',
          available_count: 1,
          booked_count: 0,
          locked_count: 0,
          blocked_count: 0,
          total_count: 1,
          slots: [{ start_time: '10:00', end_time: '11:00', price: 150000, status: 'available' }],
        },
      ],
    },
    {
      date: '2026-12-19',
      day_offset: 2,
      hours: ['10:00'],
      fields: [
        {
          field_id: 1,
          field_name: 'Lapangan 1',
          surface_type: 'Vinyl',
          available_count: 1,
          booked_count: 0,
          locked_count: 0,
          blocked_count: 0,
          total_count: 1,
          slots: [{ start_time: '10:00', end_time: '11:00', price: 150000, status: 'available' }],
        },
      ],
    },
    {
      date: '2026-12-20',
      day_offset: 3,
      hours: ['10:00'],
      fields: [
        {
          field_id: 1,
          field_name: 'Lapangan 1',
          surface_type: 'Vinyl',
          available_count: 1,
          booked_count: 0,
          locked_count: 0,
          blocked_count: 0,
          total_count: 1,
          slots: [{ start_time: '10:00', end_time: '11:00', price: 150000, status: 'available' }],
        },
      ],
    },
  ],
}

vi.mock('../hooks/useDisplayBoard', () => ({
  useDisplayBoard: () => ({
    data: mockBoard,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}))

describe('ScheduleDisplayPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('cycles slides strictly in order (0 -> 1 -> 2 -> 3 -> 0) even under React StrictMode', () => {
    render(
      <StrictMode>
        <ScheduleDisplayPage />
      </StrictMode>,
    )

    // Initially on Day 0 (17 Desember 2026)
    expect(screen.getByText(/17 Desember 2026/i)).toBeInTheDocument()

    // After 22s -> Day 1 (18 Desember 2026)
    act(() => {
      vi.advanceTimersByTime(22_000)
    })
    expect(screen.getByText(/18 Desember 2026/i)).toBeInTheDocument()

    // After 9s -> Day 2 (19 Desember 2026)
    act(() => {
      vi.advanceTimersByTime(9_000)
    })
    expect(screen.getByText(/19 Desember 2026/i)).toBeInTheDocument()

    // After 9s -> Day 3 (20 Desember 2026)
    act(() => {
      vi.advanceTimersByTime(9_000)
    })
    expect(screen.getByText(/20 Desember 2026/i)).toBeInTheDocument()

    // After 9s -> wraps back cleanly to Day 0 (17 Desember 2026)
    act(() => {
      vi.advanceTimersByTime(9_000)
    })
    expect(screen.getByText(/17 Desember 2026/i)).toBeInTheDocument()
  })
})
