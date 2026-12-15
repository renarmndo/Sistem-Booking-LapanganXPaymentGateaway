import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { displayApi } from '../api/display.api'

export const DISPLAY_POLL_INTERVAL_MS = 12_000

export function useDisplayBoard(days = 4) {
  return useQuery({
    queryKey: ['public', 'schedule-board', days] as const,
    queryFn: () => displayApi.getScheduleBoard(days),
    refetchInterval: DISPLAY_POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    placeholderData: keepPreviousData,
    retry: 2,
    staleTime: 5_000,
  })
}
